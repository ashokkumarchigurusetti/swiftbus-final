import streamlit as st
from pymongo import MongoClient
import pandas as pd
import numpy as np
import networkx as nx
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, r2_score

st.set_page_config(page_title="SwiftBus Enterprise AI & Analytics", page_icon="🚌", layout="wide")

st.markdown("""
<style>
  .kpi-card {
    background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
    border: 1px solid #e2e8f0;
    border-left: 5px solid #d84e55;
    border-radius: 10px;
    padding: 15px 18px;
    box-shadow: 0 3px 10px rgba(0,0,0,0.05);
  }
  .kpi-label { font-size: 11px; color: #64748b; font-weight: 800; text-transform: uppercase; letter-spacing: 0.4px; }
  .kpi-value { font-size: 25px; color: #0f172a; font-weight: 800; margin-top: 4px; }
</style>
""", unsafe_allow_html=True)

st.title("SwiftBus — Enterprise AI, Seaborn EDA & Graph Lab")
st.caption("Live MongoDB (`busSystemDB`) Pipeline • Role-Based Booking Analytics • ML Evaluation • MST Comparison")

@st.cache_resource
def get_db():
    return MongoClient("mongodb://127.0.0.1:27017/", serverSelectionTimeoutMS=3000)["busSystemDB"]

try:
    db = get_db()
    bookings = list(db["bookings"].find({}, {"_id": 0}))
    feedbacks = list(db["feedbacks"].find({}, {"_id": 0}))
    users_count = db["users"].count_documents({})
    files_count = db["fs.files"].count_documents({})
    db_online = True
except Exception as e:
    bookings, feedbacks, users_count, files_count, db_online = [], [], 0, 0, False
    st.error(f"MongoDB Connection Error: {e}")

with st.sidebar:
    st.header("System Telemetry")
    st.markdown(f"**DB Status:** {'🟢 Online' if db_online else '🔴 Offline'}")
    st.markdown(f"**Registered Users:** `{users_count}`")
    st.markdown(f"**GridFS ID Files:** `{files_count}`")
    if st.button("🔄 Refresh Live Data", use_container_width=True):
        st.rerun()

tab1, tab2, tab3, tab4, tab5 = st.tabs([
    "📊 Live Bookings & Heatmap",
    "🤖 AI Sentiment Engine",
    "📈 ML Evaluation (MAE & R²)",
    "🗺️ Dijkstra & MST Toggle",
    "📝 Direct DB Entry"
])

# ================= TAB 1: LIVE BOOKINGS & SEABORN HEATMAP =================
with tab1:
    if bookings:
        df = pd.DataFrame(bookings)
        df["route"] = df["from"].astype(str) + " → " + df["to"].astype(str)
        df["fare"] = pd.to_numeric(df["fare"], errors="coerce").fillna(0)
        df["status"] = df.get("status", pd.Series(["Confirmed"] * len(df))).fillna("Confirmed")
        df["busType"] = df.get("busType", pd.Series(["AC"] * len(df))).fillna("AC")

        confirmed_df = df[df["status"] != "Cancelled"]
        cancelled_cnt = int((df["status"] == "Cancelled").sum())

        c1, c2, c3, c4 = st.columns(4)
        for col, (lbl, val) in zip([c1, c2, c3, c4], [
            ("Total Bookings", f"{len(df)}"),
            ("Active Revenue", f"₹{int(confirmed_df['fare'].sum()):,}"),
            ("Avg Ticket Fare", f"₹{df['fare'].mean():,.0f}"),
            ("Cancelled Tickets", f"{cancelled_cnt}")
        ]):
            col.markdown(f'<div class="kpi-card"><div class="kpi-label">{lbl}</div><div class="kpi-value">{val}</div></div>', unsafe_allow_html=True)

        st.write("")
        ch1, ch2 = st.columns([1.2, 1])
        with ch1:
            st.subheader("Seaborn Demand Heatmap (Route × Bus Type)")
            pivot = pd.crosstab(df["route"], df["busType"])
            fig, ax = plt.subplots(figsize=(6.5, 3.8))
            sns.heatmap(pivot, annot=True, fmt="d", cmap="YlOrRd", linewidths=0.5, ax=ax)
            ax.set_xlabel("Bus Type")
            ax.set_ylabel("Route")
            st.pyplot(fig)
        with ch2:
            st.subheader("Revenue by Route (₹)")
            st.bar_chart(confirmed_df.groupby("route")["fare"].sum().sort_values(ascending=False), color="#d84e55")

        st.subheader("All Stored Booking Records")
        cols = [c for c in ["name", "userEmail", "from", "to", "date", "operator", "busType", "seatNumber", "paymentMethod", "transactionId", "fare", "refundAmount", "status"] if c in df.columns]
        st.dataframe(df[cols], use_container_width=True)
        st.download_button("⬇️ Export CSV Report", df.to_csv(index=False).encode("utf-8"), "swiftbus_enterprise_report.csv", "text/csv")
    else:
        st.info("No bookings in MongoDB yet. Log in on `localhost:5173` and book a ticket!")

# ================= TAB 2: AI SENTIMENT ENGINE =================
with tab2:
    train_texts = [
        "clean comfortable great fast on time good awesome smooth safe polite friendly best",
        "excellent nice neat spacious super wonderful loved happy punctual",
        "late dirty bad noisy delay worst rude broken uncomfortable slow terrible horrible"
    ]
    train_labels = ["Positive", "Positive", "Negative"]
    vec = CountVectorizer()
    clf = MultinomialNB().fit(vec.fit_transform(train_texts), train_labels)

    if feedbacks:
        fb_df = pd.DataFrame(feedbacks)
        fb_df["AI_Sentiment"] = clf.predict(vec.transform(fb_df["comment"].astype(str)))
        fb_df["Confidence %"] = np.round(clf.predict_proba(vec.transform(fb_df["comment"].astype(str))).max(axis=1) * 100, 1)

        m1, m2, m3 = st.columns(3)
        m1.metric("Positive Reviews", int((fb_df["AI_Sentiment"] == "Positive").sum()))
        m2.metric("Negative Reviews", int((fb_df["AI_Sentiment"] == "Negative").sum()))
        m3.metric("Avg Rating", f"{pd.to_numeric(fb_df['rating'], errors='coerce').mean():.2f} / 5")

        l, r = st.columns([1.6, 1])
        l.dataframe(fb_df, use_container_width=True)
        with r:
            fig, ax = plt.subplots(figsize=(4, 3))
            counts = fb_df["AI_Sentiment"].value_counts()
            colors = ["#16a34a" if k == "Positive" else "#dc2626" for k in counts.index]
            ax.pie(counts.values, labels=counts.index, autopct="%1.0f%%", colors=colors, startangle=90)
            ax.set_title("Sentiment Distribution")
            st.pyplot(fig)
    else:
        st.info("No feedback reviews yet.")

    st.divider()
    sample = st.text_input("Test Live Sentiment Analyzer:", "Clean bus and reached on time!")
    if st.button("Classify Review"):
        pred = clf.predict(vec.transform([sample]))[0]
        conf = clf.predict_proba(vec.transform([sample])).max() * 100
        st.success(f"Sentiment: **{pred}** ({conf:.1f}% confidence)")

# ================= TAB 3: ML EVALUATION (TRAIN/TEST, MAE, R2) =================
with tab3:
    st.subheader("Linear Regression Model Evaluation (Train/Test Split)")
    mongo_rows = [{"distance_km": float(b["distance"]), "fare": float(b["fare"])} for b in bookings if b.get("distance") and b.get("fare")]

    if len(mongo_rows) >= 6:
        ml_df = pd.DataFrame(mongo_rows)
        st.success(f"Trained live on **{len(ml_df)} MongoDB bookings**!")
    else:
        ml_df = pd.DataFrame({
            "distance_km": [135, 150, 210, 250, 275, 350, 460, 510, 575, 625, 710, 880, 1050, 1250, 1580],
            "fare": [390, 430, 590, 660, 720, 890, 1130, 1220, 1390, 1495, 1690, 2050, 2410, 2860, 3550]
        })
        st.info("Using baseline All-India dataset (re-switches automatically once 6+ MongoDB bookings exist).")

    X_train, X_test, y_train, y_test = train_test_split(ml_df[["distance_km"]], ml_df["fare"], test_size=0.25, random_state=42)
    lr = LinearRegression().fit(X_train, y_train)
    preds = lr.predict(X_test)
    mae = mean_absolute_error(y_test, preds)
    r2 = r2_score(y_test, preds) if len(y_test) > 1 else 1.0

    k1, k2, k3, k4 = st.columns(4)
    k1.metric("Train / Test Rows", f"{len(X_train)} / {len(X_test)}")
    k2.metric("MAE (Error)", f"₹{mae:.2f}")
    k3.metric("R² Score", f"{r2:.4f}")
    k4.metric("Rate per km", f"₹{lr.coef_[0]:.2f}")

    comp_df = pd.DataFrame({
        "Distance (km)": X_test["distance_km"].values,
        "Actual Fare (₹)": np.round(y_test.values, 2),
        "Predicted Fare (₹)": np.round(preds, 2),
        "Abs Error (₹)": np.round(np.abs(y_test.values - preds), 2)
    })
    c_tbl, c_plt = st.columns([1, 1.3])
    with c_tbl:
        st.write("**Actual vs. Predicted (Test Set)**")
        st.dataframe(comp_df, use_container_width=True)
    with c_plt:
        dist = st.slider("Predict Fare for Distance (km)", 100, 2200, 575, step=25)
        pf = max(250.0, float(lr.predict([[dist]])[0]))
        st.success(f"Predicted Fare for **{dist} km**: **₹{pf:,.2f}**")
        fig, ax = plt.subplots(figsize=(6.5, 3.2))
        ax.scatter(X_train["distance_km"], y_train, color="#1d4ed8", label="Train Data")
        ax.scatter(X_test["distance_km"], y_test, color="#ea580c", label="Test Data")
        xs = np.linspace(100, max(2200, ml_df["distance_km"].max()), 100).reshape(-1, 1)
        ax.plot(xs, lr.predict(xs), color="#d84e55", linewidth=2, label="Regression Line")
        ax.scatter([dist], [pf], color="#16a34a", s=110, zorder=5, label=f"Query ({dist} km)")
        ax.legend()
        ax.grid(True, alpha=0.25)
        st.pyplot(fig)

# ================= TAB 4: DIJKSTRA, KRUSKAL vs PRIM MST =================
with tab4:
    st.subheader("All-India Highway Network: BFS, DFS, Dijkstra, Kruskal & Prim MST")
    G = nx.Graph()
    edges = [
        ("Hyderabad", "Kurnool", 210), ("Kurnool", "Anantapur", 150), ("Anantapur", "Bengaluru", 215),
        ("Anantapur", "Tirupati", 250), ("Hyderabad", "Tirupati", 550), ("Tirupati", "Chennai", 135),
        ("Tirupati", "Bengaluru", 250), ("Bengaluru", "Chennai", 350), ("Bengaluru", "Mysuru", 145),
        ("Bengaluru", "Kochi", 550), ("Chennai", "Coimbatore", 510), ("Chennai", "Madurai", 460),
        ("Hyderabad", "Vijayawada", 275), ("Vijayawada", "Visakhapatnam", 350),
        ("Hyderabad", "Pune", 560), ("Pune", "Mumbai", 150), ("Mumbai", "Goa", 590),
        ("Pune", "Goa", 450), ("Hyderabad", "Nagpur", 500), ("Nagpur", "Bhopal", 350),
        ("Bhopal", "Delhi", 780), ("Mumbai", "Ahmedabad", 530), ("Ahmedabad", "Jaipur", 660),
        ("Jaipur", "Delhi", 280), ("Delhi", "Lucknow", 555), ("Delhi", "Chandigarh", 245),
        ("Lucknow", "Kolkata", 985), ("Visakhapatnam", "Kolkata", 880), ("Bengaluru", "Goa", 560)
    ]
    G.add_weighted_edges_from(edges)

    g1, g2, g3 = st.columns(3)
    cities = sorted(G.nodes())
    src = g1.selectbox("Pickup City", cities, index=cities.index("Hyderabad"))
    dst = g2.selectbox("Destination City", cities, index=cities.index("Delhi"))
    algo = g3.radio("Graph Mode", ["Dijkstra Shortest Path", "Kruskal MST", "Prim MST"], horizontal=True)

    if src != dst:
        path = nx.dijkstra_path(G, src, dst, weight="weight")
        length = nx.dijkstra_path_length(G, src, dst, weight="weight")
        mst_k = nx.minimum_spanning_tree(G, algorithm="kruskal")
        mst_p = nx.minimum_spanning_tree(G, algorithm="prim")
        total_k = sum(d["weight"] for _, _, d in mst_k.edges(data=True))
        total_p = sum(d["weight"] for _, _, d in mst_p.edges(data=True))

        if algo == "Dijkstra Shortest Path":
            st.success(f"**Dijkstra Shortest Path:** {' → '.join(path)} (**{length:,} km**)")
        elif algo == "Kruskal MST":
            st.success(f"**Kruskal MST Total Cost:** **{total_k:,} km** across {len(mst_k.edges())} highway edges")
        else:
            st.success(f"**Prim MST Total Cost:** **{total_p:,} km** across {len(mst_p.edges())} highway edges")

        with st.expander("View BFS & DFS Traversal Orders"):
            st.write("**BFS:**", " → ".join([src] + [v for _, v in nx.bfs_edges(G, src)]))
            st.write("**DFS:**", " → ".join(list(nx.dfs_preorder_nodes(G, src))))

        fig, ax = plt.subplots(figsize=(11, 5.8))
        pos = nx.spring_layout(G, seed=42, k=1.45)
        nx.draw(G, pos, with_labels=True, node_color="#dbeafe", edge_color="#cbd5e1", node_size=1200, font_size=7.5, font_weight="bold", ax=ax)

        if algo == "Dijkstra Shortest Path":
            nx.draw_networkx_edges(G, pos, edgelist=list(zip(path, path[1:])), edge_color="#d84e55", width=3.5, ax=ax)
            nx.draw_networkx_nodes(G, pos, nodelist=path, node_color="#fecaca", node_size=1400, ax=ax)
        elif algo == "Kruskal MST":
            nx.draw_networkx_edges(G, pos, edgelist=list(mst_k.edges()), edge_color="#16a34a", width=3.0, ax=ax)
        else:
            nx.draw_networkx_edges(G, pos, edgelist=list(mst_p.edges()), edge_color="#7c3aed", width=3.0, ax=ax)

        ax.set_title(f"{algo} — All-India Bus Highway Graph", fontsize=12)
        st.pyplot(fig)

# ================= TAB 5: DIRECT DB ENTRY =================
with tab5:
    st.subheader("Quick Form-to-Insight Entry")
    with st.form("quick_db_form", clear_on_submit=True):
        q1, q2, q3 = st.columns(3)
        name = q1.text_input("Passenger Name")
        pickup = q2.selectbox("Pickup", sorted(G.nodes()), index=sorted(G.nodes()).index("Hyderabad"))
        dest = q3.selectbox("Destination", sorted(G.nodes()), index=sorted(G.nodes()).index("Bengaluru"))
        q4, q5 = st.columns(2)
        btype = q4.selectbox("Bus Type", ["AC Sleeper", "Volvo AC", "Sleeper", "Non-AC"])
        fare = q5.number_input("Fare (₹)", min_value=200, value=1250, step=50)
        if st.form_submit_button("Save Directly to MongoDB") and name and db_online:
            dist_km = nx.dijkstra_path_length(G, pickup, dest) if pickup != dest else 200
            db["bookings"].insert_one({
                "name": name, "userEmail": "demo@swiftbus.com", "from": pickup, "to": dest,
                "distance": dist_km, "busType": btype, "fare": fare, "status": "Confirmed"
            })
            st.success("Inserted! Refresh Live Bookings tab to see Heatmap & KPI updates.")