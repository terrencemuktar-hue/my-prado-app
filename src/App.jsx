import { useState } from "react";
import { MapContainer, TileLayer, Marker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import "./App.css";

// Fix red pin icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const LAGOS = [6.5244, 3.3792];

const PURPOSES = [
  { name: "Airport Pickup", icon: "✈" },
  { name: "Airport Drop-off", icon: "🛬" },
  { name: "Wedding", icon: "💍" },
  { name: "Outing", icon: "🌴" },
  { name: "Business Meeting", icon: "💼" },
  { name: "Event / Party", icon: "✨" },
  { name: "VIP / Security", icon: "🛡" },
  { name: "Church / Mosque", icon: "⛪" },
  { name: "Photoshoot", icon: "📷" },
];

const COMPANIES = [
  { name: "LuxeWheel", driver: "LuxeWheel Driver", area: "Ikeja - 2.1 km", price: "₦150,000" },
  { name: "Prado Lagos Ltd", driver: "Tunde Driver", area: "Lekki - 4.5 km", price: "₦150,000" },
  { name: "Ikeja Prado Hub", driver: "Chidi Driver", area: "Maryland - 1.2 km", price: "₦145,000" },
];

export default function App() {
  const [screen, setScreen] = useState("home");
  const [menuOpen, setMenuOpen] = useState(false);
  const [purpose, setPurpose] = useState("Airport Pickup");
  const [company, setCompany] = useState(COMPANIES[0]);
  const [payMethod, setPayMethod] = useState("Card");
  const [bookings, setBookings] = useState([
    { company: "LuxeWheel", purpose: "Airport Pickup", price: "₦150,000" },
    { company: "LuxeWheel", purpose: "Airport Pickup", price: "₦150,000" },
    { company: "LuxeWheel", purpose: "Airport Pickup", price: "₦150,000" },
  ]);

  const bookNow = () => {
    setBookings([{ company: company.name, purpose, price: company.price }, ...bookings]);
    setScreen("booked");
  };

  const MapTop = () => (
    <div className="mapWrap">
      <MapContainer center={LAGOS} zoom={15} scrollWheelZoom={false} className="realMap" zoomControl={false}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Marker position={LAGOS} />
      </MapContainer>
      <div className="mapPillCenter">Move map to set location</div>
      <button className="mapPillLeft" onClick={() => {}}>◎ Use My Location</button>
      <div className="mapZoomLabel">Lagos • Zoom 15</div>
      <div className="mapHint">Tap to use map 2</div>
    </div>
  );

  return (
    <div className="appBg">
      <div className="phone">
        {/* TOP BAR */}
        <div className="topBar">
          <button className="iconBtn" onClick={() => setMenuOpen(true)}>☰</button>
          <b>MY PRADO</b>
          <button className="iconBtn">●</button>
        </div>

        {/* MENU */}
        {menuOpen && (
          <div className="menuOverlay" onClick={() => setMenuOpen(false)}>
            <div className="menu" onClick={(e) => e.stopPropagation()}>
              <div className="menuTitle">MENU</div>
              <div className="menuUser">Guest User<br /><span>Terrance Williams</span></div>
              {["Home", "My Bookings", "Companies", "Payment", "Settings", "Help & Support", "Logout"].map((m) => (
                <div key={m} className="menuItem" onClick={() => {
                  setMenuOpen(false);
                  if (m === "Home") setScreen("home");
                  if (m === "My Bookings") setScreen("bookings");
                  if (m === "Companies") setScreen("companies");
                  if (m === "Payment") setScreen("payment");
                }}>{m}</div>
              ))}
            </div>
          </div>
        )}

        {/* ============ HOME ============ */}
        {screen === "home" && (
          <>
            <MapTop />
            <div className="sheet">
              <div className="pickupLine">● Pickup: Ikeja, Lagos</div>
              <h2>Book Your Prado</h2>
              <div className="chips">
                <span className="chip active">Airport Pickup • ₦150,000</span>
                <span className="chip">6 Hours • ₦150,000</span>
                <span className="chip">12 Hour</span>
              </div>
              <div className="field"><b>● Pickup</b><span>Ikeja, Lagos</span><button className="miniBtn">My Location</button></div>
              <div className="field"><b>● Drop-off (for Single Trip)</b><span>Map Location 6.498, 3.618</span></div>
              <div className="label">Choose a Company</div>
              <div className="hint">Location • Tap to see driver</div>
              <button className="primary" onClick={() => setScreen("purpose")}>Book Prado Now</button>
              <div className="bottomNav"><span>Home</span><span>Companies</span><span>Bookings</span><span>Profile</span></div>
            </div>
          </>
        )}

        {/* ============ PURPOSE ============ */}
        {screen === "purpose" && (
          <>
            <MapTop />
            <div className="sheet">
              <h2 className="center">What is this Prado for?</h2>
              <div className="grid3">
                {PURPOSES.map((p) => (
                  <button key={p.name} className={purpose === p.name ? "purposeCard active" : "purposeCard"} onClick={() => setPurpose(p.name)}>
                    <span className="pIcon">{p.icon}</span><span>{p.name}</span>
                  </button>
                ))}
              </div>
              <div className="twoCols">
                <div><label>Date</label><div className="dateBox">Wed, 30 Aug 2024</div></div>
                <div><label>Time</label><div className="dateBox">08:30 AM</div></div>
              </div>
              <button className="primary" onClick={() => setScreen("companies")}>Continue</button>
            </div>
          </>
        )}

        {/* ============ COMPANIES ============ */}
        {screen === "companies" && (
          <>
            <MapTop />
            <div className="sheet">
              <button className="back" onClick={() => setScreen("purpose")}>‹ Back</button>
              <h2 className="center">Choose a Company</h2>
              <div className="field"><b>Pickup</b><span>Ikeja, Lagos</span></div>
              <div className="field"><b>Drop-off (for Single Trip)</b><span>Map Location</span></div>
              {COMPANIES.map((c) => (
                <button key={c.name} className={company.name === c.name ? "companyCard active" : "companyCard"} onClick={() => setCompany(c)}>
                  <b>{c.name} - {c.driver}</b><span>{c.area} • {c.price}</span>
                </button>
              ))}
              <button className="primary" onClick={() => setScreen("payment")}>Continue to Payment</button>
            </div>
          </>
        )}

        {/* ============ PAYMENT ============ */}
        {screen === "payment" && (
          <div className="sheet full">
            <button className="back" onClick={() => setScreen("companies")}>‹ Back</button>
            <h2 className="center">Payment</h2>
            <p className="center small">{purpose} • 6 Hours • ₦150,000 • {company.name}</p>
            <h3 className="center big">₦150,000 total</h3>
            {["Card", "Bank Transfer", "Pay on Arrival"].map((m) => (
              <button key={m} className={payMethod === m ? "payCard active" : "payCard"} onClick={() => setPayMethod(m)}>{m}</button>
            ))}
            <button className="primary" onClick={bookNow}>Pay & Book Prado</button>
          </div>
        )}

        {/* ============ BOOKED ============ */}
        {screen === "booked" && (
          <div className="sheet full centerPad">
            <div className="check">✓</div>
            <h2>Prado Booked</h2>
            <p>{company.name} - {company.driver}<br />{purpose} • {company.price}</p>
            <button className="primary" onClick={() => setScreen("bookings")}>View My Bookings</button>
            <button className="secondary" onClick={() => setScreen("home")}>Back to Home</button>
          </div>
        )}

        {/* ============ BOOKINGS ============ */}
        {screen === "bookings" && (
          <div className="sheet full">
            <button className="back" onClick={() => setScreen("home")}>‹ Back</button>
            <h2 className="center">My Bookings</h2>
            {bookings.map((b, i) => (
              <div key={i} className="bookingCard"><b>{b.company} - {b.purpose}</b><span>{b.price} • Confirmed</span></div>
            ))}
            <button className="primary" onClick={() => setScreen("home")}>Book Another Prado</button>
          </div>
        )}
      </div>
    </div>
  );
}