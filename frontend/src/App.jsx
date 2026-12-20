import { useState, useEffect, useRef } from 'react';
import './App.css';

const API = 'http://localhost:5000';

const CITY_POINTS = {
  Hyderabad: ['Ameerpet', 'Miyapur', 'LB Nagar', 'KPHB', 'MGBS'],
  Bengaluru: ['Majestic', 'Electronic City', 'Silk Board', 'Hebbal', 'Marathahalli'],
  Chennai: ['Koyambedu', 'Guindy', 'Tambaram', 'Velachery'],
  Tirupati: ['RTC Bus Stand', 'Alipiri', 'Renigunta', 'MR Palli'],
  Anantapur: ['RTC Bus Stand', 'Clock Tower', 'Tapovanam', 'Raptadu'],
  Kurnool: ['Checkpost', 'C-Camp', 'Bellary Chowrasta', 'RTC Stand'],
  Vijayawada: ['PNBS', 'Benz Circle', 'Auto Nagar'],
  Visakhapatnam: ['Maddilapalem', 'Dwaraka Nagar', 'Gajuwaka'],
  Pune: ['Wakad', 'Hinjewadi', 'Swargate'],
  Mumbai: ['Dadar', 'Vashi', 'Thane', 'Borivali'],
  Goa: ['Panjim', 'Madgaon', 'Mapusa'],
  Kochi: ['Vyttila Hub', 'Edappally', 'Aluva'],
  Coimbatore: ['Gandhipuram', 'Ukkadam'],
  Madurai: ['Mattuthavani', 'Periyar Bus Stand'],
  Mysuru: ['Suburban Bus Stand', 'Infosys Gate'],
  Delhi: ['Kashmere Gate ISBT', 'Anand Vihar', 'Dhaula Kuan'],
  Jaipur: ['Sindhi Camp', 'Vaishali Nagar'],
  Ahmedabad: ['Geeta Mandir', 'Satellite'],
  Nagpur: ['Ganeshpeth', 'Dharampeth'],
  Lucknow: ['Alambagh', 'Charbagh'],
  Kolkata: ['Esplanade', 'Karunamoyee']
};

const CITIES = Object.keys(CITY_POINTS).sort();

const DISTANCES = [
  ['Hyderabad', 'Bengaluru', 575], ['Hyderabad', 'Tirupati', 550], ['Hyderabad', 'Chennai', 625],
  ['Hyderabad', 'Vijayawada', 275], ['Hyderabad', 'Visakhapatnam', 620], ['Hyderabad', 'Mumbai', 710],
  ['Hyderabad', 'Pune', 560], ['Hyderabad', 'Goa', 660], ['Hyderabad', 'Delhi', 1580],
  ['Anantapur', 'Bengaluru', 215], ['Anantapur', 'Hyderabad', 360], ['Kurnool', 'Hyderabad', 210],
  ['Tirupati', 'Chennai', 135], ['Tirupati', 'Bengaluru', 250], ['Bengaluru', 'Chennai', 350],
  ['Bengaluru', 'Mysuru', 145], ['Mumbai', 'Pune', 150], ['Mumbai', 'Goa', 590],
  ['Delhi', 'Jaipur', 280], ['Delhi', 'Lucknow', 555]
];

const getDistance = (p, d) => {
  const m = DISTANCES.find(([a, b]) => (a === p && b === d) || (a === d && b === p));
  return m ? m[2] : 420;
};

const BUS_LIST = [
  { operator: 'Orange Tours & Travels', busType: 'AC Sleeper (2+1)', category: 'AC Sleeper', dep: '21:30', arr: '06:15', dur: '8h 45m', rating: 4.6, baseFare: 1450, amenity: 'WiFi • Charging' },
  { operator: 'VRL Travels', busType: 'Volvo Multi-Axle AC', category: 'Volvo AC', dep: '22:00', arr: '06:30', dur: '8h 30m', rating: 4.5, baseFare: 1250, amenity: 'Water • Blanket' },
  { operator: 'Morning Star Travels', busType: 'AC Sleeper', category: 'AC Sleeper', dep: '20:45', arr: '05:45', dur: '9h 00m', rating: 4.3, baseFare: 1500, amenity: 'Live Tracking' },
  { operator: 'Kaveri Travels', busType: 'Sleeper', category: 'Sleeper', dep: '23:00', arr: '07:45', dur: '8h 45m', rating: 4.2, baseFare: 1100, amenity: 'Reading Light' },
  { operator: 'APSRTC Amaravati', busType: 'Volvo Multi-Axle AC', category: 'Volvo AC', dep: '19:45', arr: '04:15', dur: '8h 30m', rating: 4.4, baseFare: 1050, amenity: 'Govt Express' },
  { operator: 'TSRTC Garuda Plus', busType: 'Non-AC Seater', category: 'Non-AC', dep: '18:30', arr: '03:30', dur: '9h 00m', rating: 4.0, baseFare: 780, amenity: 'Budget Express' }
];

const SEATS = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7', 'U8'];
const PROMOS = {
  FIRSTBUS: { calc: () => 150 },
  SWIFT10: { calc: (base) => Math.round(base * 0.10) },
  STUDENT20: { calc: (base) => Math.round(base * 0.20) }
};

export default function App() {
  const [tab, setTab] = useState('book');
  const [token, setToken] = useState(localStorage.getItem('sb_token') || '');
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('sb_user') || 'null'));
  const [authModal, setAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });

  const [bookings, setBookings] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [files, setFiles] = useState([]);
  const [bookedSeats, setBookedSeats] = useState([]);

  const today = new Date().toISOString().split('T')[0];
  const [routeSearch, setRouteSearch] = useState({ pickup: '', destination: '', date: today });
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [busFilter, setBusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('fare-asc');

  const [selectedBus, setSelectedBus] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [passengers, setPassengers] = useState([]);
  const [contact, setContact] = useState({ email: '', phone: '', boardingPoint: '', droppingPoint: '' });
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');

  // Payment Gateway Simulation Modal
  const [payModal, setPayModal] = useState(false);
  const [payTab, setPayTab] = useState('UPI');
  const [payOtp, setPayOtp] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');

  // Cancellation Refund Modal
  const [cancelModal, setCancelModal] = useState(null);
  const [ticketModal, setTicketModal] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [fb, setFb] = useState({ name: '', rating: 5, comment: '' });
  const [file, setFile] = useState(null);
  const [uploadMsg, setUploadMsg] = useState('');
  const [toast, setToast] = useState('');
  const searchRef = useRef(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const loadPublic = async () => {
    try {
      setFeedbacks(await (await fetch(`${API}/feedback`)).json());
      setFiles(await (await fetch(`${API}/files`)).json());
    } catch (e) { console.error(e); }
  };

  const loadBookings = async (tok = token) => {
    if (!tok) return setBookings([]);
    try {
      const res = await fetch(`${API}/bookings`, { headers: { Authorization: `Bearer ${tok}` } });
      if (res.ok) setBookings(await res.json());
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadPublic(); }, []);
  useEffect(() => { loadBookings(); }, [token]);

  useEffect(() => {
    const close = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setActiveDropdown(null);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  // Auth Handler
  const handleAuth = async (e) => {
    e.preventDefault();
    const url = authMode === 'login' ? `${API}/auth/login` : `${API}/auth/signup`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(authForm)
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.message || 'Auth failed');
    localStorage.setItem('sb_token', data.token);
    localStorage.setItem('sb_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    setAuthModal(false);
    setAuthForm({ name: '', email: '', password: '' });
    showToast(`Welcome, ${data.user.name} (${data.user.role})!`);
  };

  const logout = () => {
    localStorage.removeItem('sb_token');
    localStorage.removeItem('sb_user');
    setToken('');
    setUser(null);
    setBookings([]);
    showToast('Logged out successfully.');
  };

  // Search
  const triggerSearch = () => {
    if (!routeSearch.pickup || !routeSearch.destination) return showToast('Select both Pickup & Destination!');
    if (routeSearch.pickup === routeSearch.destination) return showToast('Pickup and Destination must differ!');
    setActiveDropdown(null);
    setSelectedBus(null);
    setIsSearching(true);
    setHasSearched(false);
    setTimeout(() => { setIsSearching(false); setHasSearched(true); }, 500);
  };

  // Select Bus & Fetch Locked Seats
  const chooseBus = async (bus) => {
    const res = await fetch(
      `${API}/booked-seats?from=${encodeURIComponent(routeSearch.pickup)}&to=${encodeURIComponent(routeSearch.destination)}&date=${routeSearch.date}&operator=${encodeURIComponent(bus.operator)}`
    );
    const locked = await res.json();
    setBookedSeats(locked);
    setSelectedBus(bus);
    setSelectedSeats([]);
    setPassengers([]);
    setAppliedPromo('');
    setPromoInput('');
    setContact({
      email: user?.email || '',
      phone: '',
      boardingPoint: CITY_POINTS[routeSearch.pickup]?.[0] || routeSearch.pickup,
      droppingPoint: CITY_POINTS[routeSearch.destination]?.[0] || routeSearch.destination
    });
    setTimeout(() => window.scrollTo({ top: 700, behavior: 'smooth' }), 80);
  };

  // Toggle Multi-Seat (1 to 4 seats)
  const toggleSeat = (seat) => {
    if (selectedSeats.includes(seat)) {
      const next = selectedSeats.filter(s => s !== seat);
      setSelectedSeats(next);
      setPassengers(passengers.filter(p => p.seat !== seat));
    } else {
      if (selectedSeats.length >= 4) return showToast('Maximum 4 seats per booking!');
      setSelectedSeats([...selectedSeats, seat]);
      setPassengers([...passengers, { seat, name: '', age: '', gender: 'Male' }]);
    }
  };

  const updatePassenger = (idx, field, value) => {
    setPassengers(prev => prev.map((p, i) => (i === idx ? { ...p, [field]: value } : p)));
  };

  const activeDistance = getDistance(routeSearch.pickup, routeSearch.destination);
  const perSeatFare = selectedBus ? Math.round(selectedBus.baseFare * Math.max(0.65, activeDistance / 550)) : 0;
  const baseFareTotal = perSeatFare * selectedSeats.length;
  const discount = appliedPromo && PROMOS[appliedPromo] ? PROMOS[appliedPromo].calc(baseFareTotal) : 0;
  const gst = Math.round(Math.max(0, baseFareTotal - discount) * 0.05);
  const totalFare = Math.max(0, baseFareTotal - discount) + gst;

  const applyPromo = (code) => {
    const key = (code || promoInput).trim().toUpperCase();
    if (!PROMOS[key]) return showToast('Invalid code! Use FIRSTBUS, SWIFT10, or STUDENT20.');
    setAppliedPromo(key);
    setPromoInput(key);
    showToast(`Applied coupon ${key}!`);
  };

  const openPayment = (e) => {
    e.preventDefault();
    if (!token) { setAuthModal(true); return showToast('Please log in to complete booking.'); }
    if (selectedSeats.length === 0) return showToast('Select at least 1 seat!');
    if (!/^\d{10}$/.test(contact.phone)) return showToast('Enter a valid 10-digit phone number!');
    if (passengers.some(p => !p.name.trim() || !p.age)) return showToast('Fill name & age for every passenger!');
    const otp = String(Math.floor(1000 + Math.random() * 9000));
    setGeneratedOtp(otp);
    setPayOtp('');
    setPayModal(true);
  };

  const confirmPaymentAndBook = async () => {
    if (payOtp !== generatedOtp) return showToast(`Wrong OTP! Enter demo OTP: ${generatedOtp}`);
    const txnId = 'TXN' + Date.now().toString().slice(-8);
    const payload = {
      name: passengers.map(p => p.name).join(', '),
      email: contact.email,
      phone: contact.phone,
      passengers: passengers.map(p => ({ ...p, age: Number(p.age) })),
      seatNumbers: selectedSeats,
      seatNumber: selectedSeats.join(', '),
      from: routeSearch.pickup,
      to: routeSearch.destination,
      distance: activeDistance,
      date: routeSearch.date,
      boardingPoint: contact.boardingPoint,
      droppingPoint: contact.droppingPoint,
      operator: selectedBus.operator,
      departureTime: selectedBus.dep,
      arrivalTime: selectedBus.arr,
      busType: selectedBus.busType,
      baseFare: baseFareTotal,
      promoCode: appliedPromo,
      discount,
      gst,
      fare: totalFare,
      paymentMethod: payTab,
      transactionId: txnId
    };

    localStorage.setItem('latestBusBooking', JSON.stringify(payload));
    const res = await fetch(`${API}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload)
    });
    const saved = await res.json();
    setPayModal(false);
    setSelectedBus(null);
    await loadBookings();
    setTicketModal(saved);
    setTab('manage');
    showToast(`Payment Success! Txn: ${txnId}`);
  };

  // Smart Cancellation & Refund
  const openCancelModal = (b) => {
    const depTime = new Date(`${b.date}T${b.departureTime || '21:00'}:00`);
    const hrs = (depTime - new Date()) / (1000 * 60 * 60);
    const pct = hrs >= 24 ? 90 : 50;
    const refund = Math.round((b.fare || 0) * (pct / 100));
    setCancelModal({ booking: b, pct, refund, hrs: Math.max(0, Math.round(hrs)) });
  };

  const confirmCancel = async () => {
    const res = await fetch(`${API}/bookings/${cancelModal.booking._id}/cancel`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();
    setCancelModal(null);
    await loadBookings();
    showToast(`Cancelled! Refund ₹${data.refundAmount} (${data.refundPercent}%) initiated.`);
  };

  const adminDelete = async (id) => {
    if (!window.confirm('Permanently delete this record (Admin)?')) return;
    await fetch(`${API}/bookings/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    loadBookings();
    showToast('Record deleted from MongoDB.');
  };

  const saveFeedback = async (e) => {
    e.preventDefault();
    await fetch(`${API}/feedback`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fb) });
    setFb({ name: '', rating: 5, comment: '' });
    loadPublic();
    showToast('Feedback submitted!');
  };

  const uploadFile = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('file', file);
    const data = await (await fetch(`${API}/upload`, { method: 'POST', body: fd })).json();
    setUploadMsg(data.message);
    setFile(null);
    loadPublic();
    showToast('ID proof uploaded to GridFS!');
  };

  const visibleBuses = BUS_LIST
    .map(b => ({ ...b, fare: Math.round(b.baseFare * Math.max(0.65, activeDistance / 550)) }))
    .filter(b => busFilter === 'All' || b.category === busFilter)
    .sort((a, b) => sortBy === 'fare-asc' ? a.fare - b.fare : sortBy === 'rating-desc' ? b.rating - a.rating : a.dep.localeCompare(b.dep));

  const filteredBookings = bookings.filter(b =>
    (b.name || '').toLowerCase().includes(searchText.toLowerCase()) ||
    `${b.from}-${b.to}`.toLowerCase().includes(searchText.toLowerCase()) ||
    (b.transactionId || '').toLowerCase().includes(searchText.toLowerCase())
  );

  return (
    <div>
      {/* NAVBAR */}
      <header className="navbar">
        <div className="brand" onClick={() => { setTab('book'); setHasSearched(false); setSelectedBus(null); }}>
          <span className="brand-icon">BUS</span> SwiftBus
        </div>
        <nav className="nav-links" style={{ alignItems: 'center' }}>
          <button className={`nav-btn ${tab === 'book' ? 'active' : ''}`} onClick={() => setTab('book')}>Bus Tickets</button>
          <button className={`nav-btn ${tab === 'manage' ? 'active' : ''}`} onClick={() => setTab('manage')}>
            {user?.role === 'admin' ? `Admin Panel (${bookings.length})` : `My Bookings (${bookings.length})`}
          </button>
          <button className={`nav-btn ${tab === 'feedback' ? 'active' : ''}`} onClick={() => setTab('feedback')}>Feedback</button>
          <button className={`nav-btn ${tab === 'upload' ? 'active' : ''}`} onClick={() => setTab('upload')}>Upload ID</button>
          {user ? (
            <div className="auth-pill">
              <span>{user.name}</span>
              <span className={`role-badge ${user.role === 'admin' ? 'admin' : ''}`}>{user.role}</span>
              <button className="btn-danger" style={{ padding: '3px 9px', fontSize: 11 }} onClick={logout}>Logout</button>
            </div>
          ) : (
            <button className="btn-primary" style={{ width: 'auto', padding: '7px 14px' }} onClick={() => setAuthModal(true)}>
              Login / Signup
            </button>
          )}
        </nav>
      </header>

      {/* BUS TICKETS TAB */}
      {tab === 'book' && (
        <>
          <section className="hero">
            <h1>India’s Next-Gen Bus Reservation System</h1>
            <p>JWT Role Security • Multi-Seat Booking • Payment OTP • Live Tracking • AI & Seaborn Analytics</p>
          </section>

          <div className="search-bar" ref={searchRef}>
            <div className="search-field">
              <label>Pickup</label>
              <input
                value={routeSearch.pickup}
                placeholder="Click for Pickup city"
                onFocus={() => setActiveDropdown('pickup')}
                onClick={() => setActiveDropdown('pickup')}
                onChange={e => { setRouteSearch({ ...routeSearch, pickup: e.target.value }); setActiveDropdown('pickup'); }}
              />
              {activeDropdown === 'pickup' && (
                <div className="dropdown-menu">
                  <div className="dropdown-header">All Major Indian Cities</div>
                  {CITIES.filter(c => c.toLowerCase().includes(routeSearch.pickup.toLowerCase())).map(city => (
                    <div key={city} className="dropdown-item" onClick={() => { setRouteSearch(p => ({ ...p, pickup: city })); setActiveDropdown('destination'); }}>
                      <b>{city}</b><small>{CITY_POINTS[city][0]}</small>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button type="button" className="swap-btn" onClick={() => setRouteSearch(p => ({ ...p, pickup: p.destination, destination: p.pickup }))}>⇄</button>
            <div className="search-field">
              <label>Destination</label>
              <input
                value={routeSearch.destination}
                placeholder="Click for Destination city"
                onFocus={() => setActiveDropdown('destination')}
                onClick={() => setActiveDropdown('destination')}
                onChange={e => { setRouteSearch({ ...routeSearch, destination: e.target.value }); setActiveDropdown('destination'); }}
              />
              {activeDropdown === 'destination' && (
                <div className="dropdown-menu">
                  <div className="dropdown-header">Select Destination</div>
                  {CITIES.filter(c => c.toLowerCase().includes(routeSearch.destination.toLowerCase())).map(city => (
                    <div key={city} className="dropdown-item" onClick={() => { setRouteSearch(p => ({ ...p, destination: city })); setActiveDropdown(null); }}>
                      <b>{city}</b><small>{routeSearch.pickup && routeSearch.pickup !== city ? `${getDistance(routeSearch.pickup, city)} km` : CITY_POINTS[city][0]}</small>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="search-field">
              <label>Journey Date</label>
              <input type="date" value={routeSearch.date} onChange={e => setRouteSearch({ ...routeSearch, date: e.target.value })} />
            </div>
            <button type="button" className="search-submit" onClick={triggerSearch}>SEARCH BUSES</button>
          </div>

          <main className="container">
            {isSearching && (
              <div className="loader-box">
                <div className="spinner" />
                <h3>Checking live seats from {routeSearch.pickup} to {routeSearch.destination}...</h3>
              </div>
            )}

            {!hasSearched && !isSearching && (
              <div className="fade-in">
                <div className="ad-banner">
                  <div>
                    <span className="ad-tag">SPONSORED AD</span>
                    <h2>Multi-Seat Group Discount + Zero Fee!</h2>
                    <p style={{ fontSize: 14, opacity: 0.9 }}>Book up to 4 seats together with instant OTP checkout & smart 90% refund protection.</p>
                  </div>
                  <button className="btn-primary" style={{ width: 'auto', background: '#facc15', color: '#0f172a' }} onClick={() => setAuthModal(true)}>
                    {user ? 'Offers Active' : 'Sign In for Offers'}
                  </button>
                </div>
                <div className="trust-bar">
                  <div><h3>21+</h3><p>Indian Metro Hubs</p></div>
                  <div><h3>JWT</h3><p>Admin & Passenger Roles</p></div>
                  <div><h3>4 Seats</h3><p>Multi-Passenger Booking</p></div>
                  <div><h3>GridFS</h3><p>Downloadable ID Proofs</p></div>
                </div>
              </div>
            )}

            {hasSearched && !isSearching && (
              <div className="fade-in results-layout">
                <aside className="filter-panel">
                  <h3>Filters & Sort</h3>
                  <div className="filter-group">
                    <label>Bus Type</label>
                    {['All', 'AC Sleeper', 'Volvo AC', 'Sleeper', 'Non-AC'].map(cat => (
                      <button key={cat} className={`filter-btn ${busFilter === cat ? 'active' : ''}`} onClick={() => setBusFilter(cat)}>{cat}</button>
                    ))}
                  </div>
                  <div className="filter-group">
                    <label>Sort By</label>
                    <select value={sortBy} onChange={e => setSortBy(e.target.value)}>
                      <option value="fare-asc">Lowest Fare</option>
                      <option value="rating-desc">Highest Rated</option>
                      <option value="dep-asc">Earliest Departure</option>
                    </select>
                  </div>
                </aside>
                <div>
                  <h2 className="section-title">{routeSearch.pickup} → {routeSearch.destination} ({activeDistance} km)</h2>
                  {visibleBuses.map(bus => (
                    <div className="bus-card" key={bus.operator}>
                      <div>
                        <div className="bus-operator">{bus.operator}</div>
                        <div className="bus-type">{bus.busType}</div>
                        <span className="rating-badge">★ {bus.rating}</span>
                        <span className="amenity">{bus.amenity}</span>
                      </div>
                      <div className="time-row"><span>{bus.dep}</span><span className="duration">{bus.dur}</span><span>{bus.arr}</span></div>
                      <div className="fare-box"><div className="fare-amount">₹{bus.fare}</div><div className="seats-left">per seat</div></div>
                      <button className="btn-primary" onClick={() => chooseBus(bus)}>SELECT SEATS (UP TO 4)</button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* MULTI-SEAT SELECTION & PER-PASSENGER CHECKOUT */}
            {selectedBus && (
              <div className="card-panel fade-in">
                <h2 className="section-title">Multi-Seat Booking — {selectedBus.operator}</h2>
                <div className="booking-grid">
                  <div className="deck-box">
                    <div className="steering">🛞 Steering (Front)</div>
                    <div className="seat-legend">
                      <span><i className="dot dot-avail" />Available</span>
                      <span><i className="dot dot-sel" />Selected ({selectedSeats.length}/4)</span>
                      <span><i className="dot dot-booked" />Booked</span>
                    </div>
                    <div className="seat-grid">
                      {SEATS.map(s => {
                        const isBooked = bookedSeats.includes(s);
                        return (
                          <button
                            key={s}
                            type="button"
                            disabled={isBooked}
                            className={`seat ${isBooked ? 'booked' : selectedSeats.includes(s) ? 'selected' : ''}`}
                            onClick={() => toggleSeat(s)}
                          >
                            {s}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <form onSubmit={openPayment}>
                    {passengers.length === 0 ? (
                      <p style={{ color: '#6b7280', marginBottom: 14 }}>Click 1 to 4 seats on the deck to enter passenger details.</p>
                    ) : (
                      passengers.map((p, idx) => (
                        <div className="pax-card" key={p.seat}>
                          <div className="seat-chip">{p.seat}</div>
                          <input placeholder="Full Name" value={p.name} onChange={e => updatePassenger(idx, 'name', e.target.value)} required style={{ padding: 7, border: '1px solid #d1d5db', borderRadius: 6 }} />
                          <input type="number" min="1" max="120" placeholder="Age" value={p.age} onChange={e => updatePassenger(idx, 'age', e.target.value)} required style={{ padding: 7, border: '1px solid #d1d5db', borderRadius: 6 }} />
                          <select value={p.gender} onChange={e => updatePassenger(idx, 'gender', e.target.value)} style={{ padding: 7, border: '1px solid #d1d5db', borderRadius: 6 }}>
                            <option>Male</option><option>Female</option><option>Other</option>
                          </select>
                        </div>
                      ))
                    )}

                    <div className="form-grid" style={{ marginTop: 10 }}>
                      <div className="form-group"><label>Contact Email</label><input type="email" value={contact.email} onChange={e => setContact({ ...contact, email: e.target.value })} required /></div>
                      <div className="form-group"><label>10-Digit Mobile</label><input value={contact.phone} onChange={e => setContact({ ...contact, phone: e.target.value })} placeholder="9876543210" required /></div>
                      <div className="form-group"><label>Boarding Point</label><select value={contact.boardingPoint} onChange={e => setContact({ ...contact, boardingPoint: e.target.value })}>{(CITY_POINTS[routeSearch.pickup] || [routeSearch.pickup]).map(pt => <option key={pt}>{pt}</option>)}</select></div>
                      <div className="form-group"><label>Dropping Point</label><select value={contact.droppingPoint} onChange={e => setContact({ ...contact, droppingPoint: e.target.value })}>{(CITY_POINTS[routeSearch.destination] || [routeSearch.destination]).map(pt => <option key={pt}>{pt}</option>)}</select></div>
                      <div className="form-group"><label>Promo Code (FIRSTBUS/SWIFT10/STUDENT20)</label><input value={promoInput} onChange={e => setPromoInput(e.target.value)} placeholder="Coupon" /></div>
                      <div className="form-group" style={{ justifyContent: 'flex-end' }}><button type="button" className="btn-secondary" onClick={() => applyPromo()}>Apply</button></div>
                    </div>

                    <div className="fare-summary" style={{ marginTop: 12 }}>
                      <div className="fare-row"><span>Base Fare ({selectedSeats.length} × ₹{perSeatFare})</span><b>₹{baseFareTotal}</b></div>
                      {discount > 0 && <div className="fare-row" style={{ color: '#15803d' }}><span>Coupon ({appliedPromo})</span><b>− ₹{discount}</b></div>}
                      <div className="fare-row"><span>GST (5%)</span><b>₹{gst}</b></div>
                      <div className="fare-row fare-total"><span>Total Payable</span><span>₹{totalFare}</span></div>
                    </div>
                    <button type="submit" className="btn-primary" style={{ marginTop: 12 }}>PROCEED TO PAYMENT (₹{totalFare})</button>
                  </form>
                </div>
              </div>
            )}
          </main>
        </>
      )}

      {/* MY BOOKINGS / ADMIN PANEL */}
      {tab === 'manage' && (
        <main className="container fade-in" style={{ marginTop: 26 }}>
          <div className="card-panel">
            <h2 className="section-title">{user?.role === 'admin' ? 'Admin Control Panel — All Bookings' : 'My Bookings & Live Bus Tracking'}</h2>
            {!user ? (
              <p>Please <button className="btn-secondary" onClick={() => setAuthModal(true)}>Login</button> to view your tickets.</p>
            ) : (
              <>
                <div className="form-group" style={{ marginBottom: 14 }}>
                  <input placeholder="Search by passenger, route, or Transaction ID..." value={searchText} onChange={e => setSearchText(e.target.value)} />
                </div>
                {filteredBookings.map(b => (
                  <div className="ticket-card" key={b._id} style={{ display: 'block' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                      <div>
                        <span className="pnr">PNR: {b._id.slice(-6).toUpperCase()}</span>
                        <span className={b.status === 'Cancelled' ? 'cancelled-badge' : 'status-badge'}>{b.status || 'Confirmed'}</span>
                        {b.transactionId && <span className="amenity">{b.paymentMethod} • {b.transactionId}</span>}
                        <h3 style={{ marginTop: 6 }}>{b.from} → {b.to} &nbsp;({b.date})</h3>
                        <p style={{ fontSize: 13, color: '#4b5563' }}>Passengers: <b>{b.name}</b> | Seats: <b>{b.seatNumber}</b> | {b.operator}</p>
                        {b.status === 'Cancelled' && <p style={{ fontSize: 12, color: '#b91c1c' }}>Refund Initiated: <b>₹{b.refundAmount}</b></p>}
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div className="fare-amount" style={{ marginBottom: 8 }}>₹{b.fare}</div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <button className="btn-dark" onClick={() => setTicketModal(b)}>E-Ticket</button>
                          {b.status !== 'Cancelled' && <button className="btn-secondary" onClick={() => openCancelModal(b)}>Cancel (Refund)</button>}
                          {user.role === 'admin' && <button className="btn-danger" onClick={() => adminDelete(b._id)}>Delete</button>}
                        </div>
                      </div>
                    </div>

                    {/* Live Journey Tracking Mock */}
                    {b.status !== 'Cancelled' && (
                      <div className="timeline">
                        <div className="tl-step done"><div className="tl-dot" />{b.boardingPoint || b.from}<br /><small>{b.departureTime}</small></div>
                        <div className="tl-step active"><div className="tl-dot" />Highway Rest Stop<br /><small>Live En-Route</small></div>
                        <div className="tl-step"><div className="tl-dot" />Toll / Mid City<br /><small>Upcoming</small></div>
                        <div className="tl-step"><div className="tl-dot" />{b.droppingPoint || b.to}<br /><small>{b.arrivalTime}</small></div>
                      </div>
                    )}
                  </div>
                ))}
              </>
            )}
          </div>
        </main>
      )}

      {/* FEEDBACK TAB */}
      {tab === 'feedback' && (
        <main className="container fade-in" style={{ marginTop: 26, maxWidth: 680 }}>
          <div className="card-panel">
            <h2 className="section-title">Passenger Feedback (AI Sentiment Synced)</h2>
            <form onSubmit={saveFeedback} className="form-grid">
              <div className="form-group"><label>Name</label><input value={fb.name} onChange={e => setFb({ ...fb, name: e.target.value })} required /></div>
              <div className="form-group"><label>Rating</label><select value={fb.rating} onChange={e => setFb({ ...fb, rating: Number(e.target.value) })}><option value={5}>5 ★</option><option value={4}>4 ★</option><option value={3}>3 ★</option><option value={2}>2 ★</option><option value={1}>1 ★</option></select></div>
              <div className="form-group full"><label>Comment</label><textarea rows="3" value={fb.comment} onChange={e => setFb({ ...fb, comment: e.target.value })} required /></div>
              <div className="form-group full"><button type="submit" className="btn-primary">SUBMIT FEEDBACK</button></div>
            </form>
            {feedbacks.map(f => <div className="review-card" key={f._id}><b>{f.name}</b> <span className="rating-badge">★ {f.rating}</span><p>{f.comment}</p></div>)}
          </div>
        </main>
      )}

      {/* GRIDFS UPLOAD + DOWNLOAD TAB */}
      {tab === 'upload' && (
        <main className="container fade-in" style={{ marginTop: 26, maxWidth: 600 }}>
          <div className="card-panel">
            <h2 className="section-title">ID Proof Vault (MongoDB GridFS Upload & Download)</h2>
            <form onSubmit={uploadFile}>
              <div className="form-group" style={{ marginBottom: 12 }}>
                <label>Select PDF / JPG / PNG</label>
                <input type="file" onChange={e => setFile(e.target.files[0])} required />
              </div>
              <button type="submit" className="btn-primary">UPLOAD TO GRIDFS</button>
            </form>
            {uploadMsg && <div className="alert-ok">{uploadMsg}</div>}
            <h3 style={{ marginTop: 18, fontSize: 15 }}>Stored Files ({files.length})</h3>
            {files.map(f => (
              <div className="file-row" key={f._id}>
                <span>{f.filename}</span>
                <a href={`${API}/files/${f._id}`} target="_blank" rel="noreferrer" className="btn-secondary" style={{ textDecoration: 'none' }}>Preview / Download</a>
              </div>
            ))}
          </div>
        </main>
      )}

      {/* AUTH MODAL */}
      {authModal && (
        <div className="modal-backdrop" onClick={() => setAuthModal(false)}>
          <div className="eticket-modal" onClick={e => e.stopPropagation()}>
            <div className="eticket-head">
              <h3>{authMode === 'login' ? 'SwiftBus Login' : 'Create Passenger Account'}</h3>
              <button className="btn-secondary" onClick={() => setAuthModal(false)}>✕</button>
            </div>
            <form onSubmit={handleAuth} className="eticket-body form-grid">
              {authMode === 'signup' && (
                <div className="form-group full"><label>Full Name</label><input value={authForm.name} onChange={e => setAuthForm({ ...authForm, name: e.target.value })} required /></div>
              )}
              <div className="form-group full"><label>Email</label><input type="email" value={authForm.email} onChange={e => setAuthForm({ ...authForm, email: e.target.value })} required /></div>
              <div className="form-group full"><label>Password (6+ chars)</label><input type="password" value={authForm.password} onChange={e => setAuthForm({ ...authForm, password: e.target.value })} required /></div>
              <div className="form-group full"><button type="submit" className="btn-primary">{authMode === 'login' ? 'LOGIN' : 'SIGN UP'}</button></div>
              <div className="form-group full" style={{ fontSize: 12, textAlign: 'center', color: '#6b7280' }}>
                <span style={{ cursor: 'pointer', color: '#d84e55', fontWeight: 700 }} onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}>
                  {authMode === 'login' ? 'New user? Create an account' : 'Already have an account? Login'}
                </span>
                <div style={{ marginTop: 6 }}>Demo Admin: <b>admin@swiftbus.com</b> / <b>admin123</b></div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PAYMENT GATEWAY SIMULATION MODAL */}
      {payModal && (
        <div className="modal-backdrop" onClick={() => setPayModal(false)}>
          <div className="eticket-modal" onClick={e => e.stopPropagation()}>
            <div className="eticket-head"><h3>Payment Checkout — ₹{totalFare}</h3><button className="btn-secondary" onClick={() => setPayModal(false)}>✕</button></div>
            <div className="eticket-body">
              <div className="pay-tabs">
                {['UPI', 'Card', 'NetBanking'].map(m => (
                  <button key={m} type="button" className={`pay-tab ${payTab === m ? 'active' : ''}`} onClick={() => setPayTab(m)}>{m}</button>
                ))}
              </div>
              <p style={{ fontSize: 13, marginBottom: 8 }}>Paying via <b>{payTab}</b> • Demo OTP sent: <b style={{ color: '#d84e55' }}>{generatedOtp}</b></p>
              <div className="form-group">
                <label>Enter 4-Digit OTP</label>
                <input value={payOtp} onChange={e => setPayOtp(e.target.value)} placeholder={`Enter ${generatedOtp}`} />
              </div>
            </div>
            <div className="eticket-foot">
              <button className="btn-secondary" onClick={() => setPayModal(false)}>Cancel</button>
              <button className="btn-primary" style={{ width: 'auto' }} onClick={confirmPaymentAndBook}>Verify OTP & Pay</button>
            </div>
          </div>
        </div>
      )}

      {/* SMART CANCELLATION & REFUND MODAL */}
      {cancelModal && (
        <div className="modal-backdrop" onClick={() => setCancelModal(null)}>
          <div className="eticket-modal" onClick={e => e.stopPropagation()}>
            <div className="eticket-head"><h3>Cancellation & Refund Calculator</h3><button className="btn-secondary" onClick={() => setCancelModal(null)}>✕</button></div>
            <div className="eticket-body">
              <p>Route: <b>{cancelModal.booking.from} → {cancelModal.booking.to}</b> ({cancelModal.booking.date})</p>
              <p>Hours before departure: <b>{cancelModal.hrs} hrs</b></p>
              <p>Refund Tier: <b>{cancelModal.pct}%</b> ({cancelModal.pct === 90 ? '> 24 hrs policy' : '< 24 hrs policy'})</p>
              <h3 style={{ color: '#15803d', marginTop: 10 }}>Refund Amount: ₹{cancelModal.refund}</h3>
            </div>
            <div className="eticket-foot">
              <button className="btn-secondary" onClick={() => setCancelModal(null)}>Keep Ticket</button>
              <button className="btn-danger" onClick={confirmCancel}>Confirm Cancellation</button>
            </div>
          </div>
        </div>
      )}

      {/* PRINTABLE E-TICKET MODAL */}
      {ticketModal && (
        <div className="modal-backdrop" onClick={() => setTicketModal(null)}>
          <div className="eticket-modal" onClick={e => e.stopPropagation()}>
            <div className="eticket-head">
              <div><h3 style={{ margin: 0 }}>SwiftBus E-Ticket</h3><small>PNR: {ticketModal._id?.slice(-6).toUpperCase()}</small></div>
              <span className={ticketModal.status === 'Cancelled' ? 'cancelled-badge' : 'status-badge'}>{ticketModal.status}</span>
            </div>
            <div className="eticket-body">
              <p style={{ fontSize: 17, fontWeight: 800 }}>{ticketModal.from} → {ticketModal.to}</p>
              <div className="eticket-grid">
                <div><b>Passengers:</b> {ticketModal.name}</div>
                <div><b>Seats:</b> {ticketModal.seatNumber}</div>
                <div><b>Operator:</b> {ticketModal.operator}</div>
                <div><b>Date:</b> {ticketModal.date}</div>
                <div><b>Boarding:</b> {ticketModal.boardingPoint}</div>
                <div><b>Dropping:</b> {ticketModal.droppingPoint}</div>
                <div><b>Payment:</b> {ticketModal.paymentMethod || 'UPI'}</div>
                <div><b>Txn ID:</b> {ticketModal.transactionId || '—'}</div>
                <div><b>Total Paid:</b> ₹{ticketModal.fare}</div>
                {ticketModal.refundAmount > 0 && <div style={{ color: '#b91c1c' }}><b>Refund:</b> ₹{ticketModal.refundAmount}</div>}
              </div>
            </div>
            <div className="eticket-foot">
              <button className="btn-secondary" onClick={() => setTicketModal(null)}>Close</button>
              <button className="btn-primary" style={{ width: 'auto' }} onClick={() => window.print()}>Print / Save PDF</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}