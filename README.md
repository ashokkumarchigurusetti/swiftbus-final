# SwiftBus — Full-Stack Bus Reservation System

**SwiftBus** is a full-stack Bus Ticket Reservation System built by combining all 5 Full Stack Development (FSD) lab modules into one working application. Inspired by real-world platforms like RedBus and AbhiBus, it connects a **React** frontend, a **Node.js/Express** REST API with **MongoDB & GridFS**, and a **Python Streamlit** AI, ML, and Graph Analytics dashboard.

---

## Features

### Frontend (React + CSS)
- **RedBus-Style Search UI:** Searchable click-to-open **Pickup** and **Destination** dropdowns covering 21+ major Indian cities with city-specific boarding/dropping points and route distances.
- **Search-First Flow:** Displays promotional offers and banners before search, with loading animation and filter/sort sidebar (AC Sleeper, Volvo AC, Sleeper, Non-AC; sort by fare, rating, or departure).
- **Multi-Seat Booking & Live Seat Locking:** Select 1 to 4 seats across Lower (`L1–L8`) and Upper (`U1–U8`) decks with per-passenger details and real-time seat locking from MongoDB.
- **Offers, GST & Checkout:** Working promo codes (`FIRSTBUS`, `SWIFT10`, `STUDENT20`), automatic 5% GST calculation, and a simulated payment gateway (**UPI / Card / NetBanking** + demo OTP + Transaction ID).
- **My Bookings & Admin Panel:** Role-based ticket view with PNR, **Printable E-Ticket** modal, live journey tracking timeline, and **Smart Cancellation & Refund Calculator** (90% refund > 24 hrs, 50% < 24 hrs).
- **Feedback & ID Vault:** Submit passenger ratings/reviews synced to the AI sentiment engine, and upload/preview/download ID proofs stored in **MongoDB GridFS**.

### Backend (Node.js + Express + MongoDB)
- **Authentication & Authorization:** Signup/Login using **bcryptjs** password hashing and **JWT** tokens with `passenger` and `admin` roles.
- **RESTful API:** Full CRUD endpoints for bookings, feedback, booked-seat locking, cancellation/refund updates, and GridFS file streaming.
- **Local Backup:** Latest booking payload is also saved in browser `localStorage` as JSON.

### Python AI, ML & Graph Analytics Dashboard (Streamlit)
- **Live Bookings & Seaborn EDA:** Real-time MongoDB (`busSystemDB`) KPI cards, route revenue chart, **Seaborn demand heatmap** (Route × Bus Type), and CSV export.
- **AI Sentiment Engine:** `CountVectorizer` + `MultinomialNB` classifier tagging live passenger feedback as Positive or Negative with confidence % and a pie chart.
- **ML Fare Prediction:** `LinearRegression` model with Train/Test split, **MAE**, **R² Score**, actual vs. predicted comparison table, and interactive distance slider.
- **All-India Route Graphs:** Interactive **NetworkX** highway graph supporting **BFS**, **DFS**, **Dijkstra Shortest Path**, and a **Kruskal vs. Prim MST** toggle.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React (Vite), HTML5, CSS3, Fetch API, `localStorage` |
| **Backend** | Node.js, Express.js, Mongoose, JWT, bcryptjs, Multer, CORS |
| **Database** | MongoDB Community Server, MongoDB GridFS (`fs.files`, `fs.chunks`) |
| **Analytics & AI** | Python 3, Streamlit, PyMongo, Pandas, NumPy, Matplotlib, Seaborn, Scikit-learn, NetworkX |
| **Version Control** | Git & GitHub |

---

## FSD Lab Module Mapping

| Module | Concepts Implemented in SwiftBus |
| :--- | :--- |
| **Module I** | Responsive HTML5/CSS3 layout, client-side validation, `localStorage` JSON backup, Git & GitHub |
| **Module II** | Node.js/Express REST API, CORS, Mongoose schemas, JWT + bcrypt authentication |
| **Module III** | React controlled forms, CRUD with search, Fetch API integration, MongoDB GridFS upload/download |
| **AI / ML** | Naive Bayes feedback sentiment analysis, Linear Regression fare prediction with Train/Test split |
| **Unit V** | PyMongo data extraction, Pandas/NumPy EDA, Seaborn heatmap, Streamlit dashboard, BFS/DFS/Dijkstra/Kruskal/Prim |

---

## Project Structure

```text
bus-reservation-final/
├── backend/
│   ├── server.js          # Express API, JWT auth, MongoDB schemas & GridFS
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx        # Full React UI (search, multi-seat, checkout, CRUD, GridFS)
│   │   └── App.css        # Styling & animations
│   └── package.json
├── analytics/
│   └── app.py             # Streamlit AI, ML, Seaborn EDA & Graph dashboard
└── .gitignore
