const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { GridFSBucket, ObjectId } = require('mongodb');

const app = express();
const JWT_SECRET = process.env.JWT_SECRET || 'swiftbus_super_secret_2026';

app.use(cors());
app.use(express.json());

// ================= SCHEMAS =================
const User = mongoose.model('User', {
  name: String,
  email: { type: String, unique: true, required: true },
  passwordHash: String,
  role: { type: String, enum: ['passenger', 'admin'], default: 'passenger' }
});

const Booking = mongoose.model('Booking', {
  userId: String,
  userEmail: String,
  name: String,
  email: String,
  phone: String,
  passengers: [{ name: String, age: Number, gender: String, seat: String }],
  seatNumbers: [String],
  seatNumber: String,
  from: String,
  to: String,
  distance: Number,
  date: String,
  boardingPoint: String,
  droppingPoint: String,
  operator: String,
  departureTime: String,
  arrivalTime: String,
  busType: String,
  baseFare: Number,
  promoCode: String,
  discount: Number,
  gst: Number,
  fare: Number,
  paymentMethod: String,
  transactionId: String,
  refundAmount: { type: Number, default: 0 },
  status: { type: String, default: 'Confirmed' }
});

const Feedback = mongoose.model('Feedback', {
  name: String,
  rating: Number,
  comment: String
});

const upload = multer();
let bucket;

// ================= AUTH MIDDLEWARE =================
const verifyToken = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Please log in first.' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: 'Session expired. Log in again.' });
  }
};

// ================= AUTH ROUTES =================
app.post('/auth/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password || password.length < 6) {
      return res.status(400).json({ message: 'Valid name, email & 6+ char password required.' });
    }
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ message: 'Email already registered.' });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email: email.toLowerCase(), passwordHash, role: 'passenger' });
    const token = jwt.sign({ id: user._id, name: user.name, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '2d' });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase() });
    if (!user) return res.status(401).json({ message: 'Invalid email or password.' });
    const ok = await bcrypt.compare(password || '', user.passwordHash);
    if (!ok) return res.status(401).json({ message: 'Invalid email or password.' });

    const token = jwt.sign({ id: user._id, name: user.name, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '2d' });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ================= SEAT LOCKING (PUBLIC) =================
app.get('/booked-seats', async (req, res) => {
  const { from, to, date, operator } = req.query;
  const rows = await Booking.find({ from, to, date, operator, status: 'Confirmed' });
  const seats = rows.flatMap(r => (r.seatNumbers && r.seatNumbers.length ? r.seatNumbers : [r.seatNumber]));
  res.json(seats.filter(Boolean));
});

// ================= BOOKINGS CRUD (ROLE-BASED) =================
app.get('/bookings', verifyToken, async (req, res) => {
  const query = req.user.role === 'admin' ? {} : { userId: req.user.id };
  res.json(await Booking.find(query).sort({ _id: -1 }));
});

app.post('/bookings', verifyToken, async (req, res) => {
  const payload = {
    ...req.body,
    userId: req.user.id,
    userEmail: req.user.email,
    status: 'Confirmed'
  };
  res.json(await Booking.create(payload));
});

app.put('/bookings/:id', verifyToken, async (req, res) => {
  const b = await Booking.findById(req.params.id);
  if (!b) return res.status(404).json({ message: 'Booking not found' });
  if (req.user.role !== 'admin' && b.userId !== req.user.id) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  res.json(await Booking.findByIdAndUpdate(req.params.id, req.body, { new: true }));
});

app.put('/bookings/:id/cancel', verifyToken, async (req, res) => {
  const b = await Booking.findById(req.params.id);
  if (!b) return res.status(404).json({ message: 'Booking not found' });
  if (req.user.role !== 'admin' && b.userId !== req.user.id) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  const depDateTime = new Date(`${b.date}T${b.departureTime || '21:00'}:00`);
  const hoursLeft = (depDateTime - new Date()) / (1000 * 60 * 60);
  const pct = hoursLeft >= 24 ? 0.90 : 0.50;
  const refundAmount = Math.round((b.fare || 0) * pct);

  b.status = 'Cancelled';
  b.refundAmount = refundAmount;
  await b.save();
  res.json({ booking: b, refundPercent: Math.round(pct * 100), refundAmount });
});

app.delete('/bookings/:id', verifyToken, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only Admins can permanently delete bookings.' });
  }
  res.json(await Booking.findByIdAndDelete(req.params.id));
});

// ================= FEEDBACK =================
app.get('/feedback', async (req, res) => res.json(await Feedback.find().sort({ _id: -1 })));
app.post('/feedback', async (req, res) => res.json(await Feedback.create(req.body)));

// ================= GRIDFS UPLOAD + LIST + DOWNLOAD =================
app.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file selected' });
  const stream = bucket.openUploadStream(req.file.originalname, { contentType: req.file.mimetype });
  stream.end(req.file.buffer, () => res.json({ message: 'File uploaded to MongoDB GridFS!' }));
});

app.get('/files', async (req, res) => res.json(await bucket.find().toArray()));

app.get('/files/:id', async (req, res) => {
  try {
    const id = new ObjectId(req.params.id);
    const files = await bucket.find({ _id: id }).toArray();
    if (!files.length) return res.status(404).send('File not found');
    res.set('Content-Type', files[0].contentType || 'application/octet-stream');
    res.set('Content-Disposition', `inline; filename="${files[0].filename}"`);
    bucket.openDownloadStream(id).pipe(res);
  } catch {
    res.status(400).send('Invalid file ID');
  }
});

// ================= DB CONNECT & DEFAULT ADMIN SEED =================
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/busSystemDB';
mongoose.connect(MONGO_URI)
  .then(async () => {
    bucket = new GridFSBucket(mongoose.connection.db);
    const adminExists = await User.findOne({ email: 'admin@swiftbus.com' });
    if (!adminExists) {
      const passwordHash = await bcrypt.hash('admin123', 10);
      await User.create({ name: 'SwiftBus Admin', email: 'admin@swiftbus.com', passwordHash, role: 'admin' });
      console.log('Seeded Admin -> admin@swiftbus.com / admin123');
    }
    const PORT = process.env.PORT || 5000;
    console.log('Connected to MongoDB (busSystemDB)');
    app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));
  })
  .catch(err => console.error('DB Error:', err.message));