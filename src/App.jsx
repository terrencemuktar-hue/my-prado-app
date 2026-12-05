import React, { useState, useEffect, useRef } from "react";
import "./App.css";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = (SUPABASE_URL && SUPABASE_KEY && SUPABASE_URL.startsWith("http")) ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;

const AREAS = [
  { name: "Ikeja", lat: 6.6018, lng: 3.3515 },
  { name: "Lekki Phase 1", lat: 6.4474, lng: 3.4726 },
  { name: "Victoria Island", lat: 6.4281, lng: 3.4219 },
  { name: "Ikoyi", lat: 6.4531, lng: 3.4369 },
  { name: "Surulere", lat: 6.4978, lng: 3.3535 },
  { name: "Ajah", lat: 6.4698, lng: 3.5852 },
];
const FALLBACK_IMG = "https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?w=900&q=80";
const TRIP_TYPES = [
  { id: "single", label: "Single Drop", desc: "One way • Pickup to destination" },
  { id: "six", label: "6 Hours", desc: "6 hrs • 80km included" },
  { id: "twelve", label: "12 Hours", desc: "12 hrs • 160km included" },
  { id: "airport", label: "Airport", desc: "Airport pickup / drop-off" },
];
const PAYMENTS = [
  { id: "paystack", title: "Pay to Company's Paystack", desc: "Pay to this company's Paystack account — Card, Transfer, USSD", badge: "Only Method" },
];
const demoPaystackFor = (company) => {
  const code = String(company?.company_code || "DEMO-0000").replace(/[^A-Z0-9]/g, "");
  const num = String(code.split("").reduce((s, c) => s + c.charCodeAt(0), 0) * 7919 % 10000000000).padStart(10, "0");
  return { bank: "Paystack / Wema Bank (Demo)", accountNumber: num.slice(0, 10), accountName: (company?.company_name || "COMPANY").toUpperCase() + " — MY PRADO", referencePrefix: "PRADO-" + code };
};
const toRad = (d) => d * Math.PI / 180;
const isValidCoord = (v) => v !== null && v !== undefined && v !== "" && !Number.isNaN(Number(v));
const haversineKm = (aLat, aLng, bLat, bLng) => {
  if (!isValidCoord(aLat) || !isValidCoord(aLng) || !isValidCoord(bLat) || !isValidCoord(bLng)) return null;
  const R = 6371, dLat = toRad(Number(bLat) - Number(aLat)), dLng = toRad(Number(bLng) - Number(aLng));
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(Number(aLat))) * Math.cos(toRad(Number(bLat))) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
};
const realEtaMin = (driverLat, driverLng, riderLat, riderLng) => {
  const km = haversineKm(driverLat, driverLng, riderLat, riderLng);
  if (km === null) return null;
  if (km < 0.3) return 0;
  return Math.max(1, Math.round(km / 0.5));
};
const formatTel = (p) => { const d = String(p || "").replace(/\D/g, ""); if (!d) return ""; if (d.startsWith("0")) return "+234" + d.slice(1); if (d.startsWith("234")) return "+" + d; return "+" + d; };
const norm = (s) => (s || "").toString().toLowerCase().trim();
const cleanPhone = (p) => { const d = String(p || "").replace(/\D/g, ""); if (!d) return ""; if (d.startsWith("0")) return "234" + d.slice(1); return d; };
const stop = (e) => e.stopPropagation();

function LiveMap({ rider, driverPos, trail, dest, phase, height = 400 }) {
  const safeRider = rider && isValidCoord(rider.lat) && isValidCoord(rider.lng) ? rider : { lat: 6.4474, lng: 3.4726 };
  const safeDest = dest && isValidCoord(dest.lat) && isValidCoord(dest.lng) ? dest : null;
  const pts = [safeRider, driverPos, safeDest, ...(Array.isArray(trail) ? trail : [])].filter(p => p && isValidCoord(p?.lat) && isValidCoord(p?.lng));
  const midLat = pts.length ? pts.reduce((s, p) => s + Number(p.lat), 0) / pts.length : 6.4474;
  const midLng = pts.length ? pts.reduce((s, p) => s + Number(p.lng), 0) / pts.length : 3.4726;
  const lats = pts.map(p => Number(p.lat)), lngs = pts.map(p => Number(p.lng));
  const minLat = pts.length ? Math.min(...lats) : midLat, maxLat = pts.length ? Math.max(...lats) : midLat;
  const minLng = pts.length ? Math.min(...lngs) : midLng, maxLng = pts.length ? Math.max(...lngs) : midLng;
  const padLat = Math.max(0.015, (maxLat - minLat) * 0.6 + 0.01);
  const padLng = Math.max(0.02, (maxLng - minLng) * 0.6 + 0.01);
  const bbox = `${lng - 0.02},${lat - 0.02},${lng + 0.02},${lat + 0.02}`;
  const toXY = (lat, lng) => ({ x: Math.min(98, Math.max(2, ((Number(lng) - (midLng - padLng)) / (padLng * 2)) * 100)), y: Math.min(98, Math.max(2, (1 - (Number(lat) - (midLat - padLat)) / (padLat * 2)) * 100)) });
  const riderXY = toXY(safeRider.lat, safeRider.lng);
  const driverXY = driverPos && isValidCoord(driverPos.lat) && isValidCoord(driverPos.lng) ? toXY(driverPos.lat, driverPos.lng) : null;
  const destXY = safeDest ? toXY(safeDest.lat, safeDest.lng) : null;
  const targetXY = phase === "to_destination" ? destXY : riderXY;
  const routePath = driverXY && targetXY ? `${driverXY.x.toFixed(1)} ${driverXY.y.toFixed(1)} L ${targetXY.x.toFixed(1)} ${targetXY.y.toFixed(1)}` : "";
  const trailPts = (Array.isArray(trail) ? trail : []).filter(p => p && isValidCoord(p?.lat) && isValidCoord(p?.lng)).map(p => toXY(p.lat, p.lng));
  const trailPath = trailPts.map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" L ");
  return (
    <div className="streetMap" style={{ height, overflow: "hidden", position: "relative", borderRadius: 16 }}>
      <iframe title="live-map" src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik`} style={{ border: 0, width: "100%", height: "100%" }} />
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 30, background: "#F5EFE0", zIndex: 5 }} />
      <div className="zoomCover" /><div className="attrCover" />
      {trailPath && <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 6, pointerEvents: "none" }}><path d={`M ${trailPath}`} fill="none" stroke="#111" strokeWidth="2.6" /></svg>}
      {routePath && <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 6, pointerEvents: "none" }}><path d={`M ${routePath}`} fill="none" stroke="#C9A227" strokeWidth="3" strokeDasharray="3 2" /></svg>}
      <div className="youPin" style={{ left: `${riderXY.y}%`, zIndex: 7 }}><div className="youDot" /><span>You — Pickup</span></div>
      {destXY && <div className="youPin" style={{ left: `${destXY.y}%`, zIndex: 7 }}><div className="youDot" style={{ background: "#C9A227" }} /><span>Destination</span></div>}
      {driverXY && <div className="driverMarker" style={{ left: `${driverXY.y}%`, zIndex: 8 }}><div className="driverCar">PRADO</div><div className="pulse" /><span className="driverLabel">{driverPos?.name || "Driver"}</span></div>}
    </div>
  );
}
function StreetMap({ lat, lng, height = 380, children }) {
  const bbox = `${lng - 0.02},${lat - 0.02},${lng + 0.02},${lat + 0.02}`;
  return (<div className="streetMap" style={{ height, overflow: "hidden", position: "relative", borderRadius: 16 }}><iframe title="map" src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik`} style={{ border: 0, width: "100%", height: "100%" }} /><div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 30, background: "#F5EFE0", zIndex: 5 }} /><div className="zoomCover" /><div className="attrCover" />{children}</div>);
}
function DriverAvatar({ initials, photo, size = "md" }) {
  const sz = size === "lg" ? 72 : size === "sm" ? 36 : 52;
  if (photo) return <img src={photo} alt="" style={{ width: sz, height: sz, objectFit: "cover", borderRadius: "50%", border: "2px solid #C9A227", flexShrink: 0 }} />;
  return <div style={{ width: sz, height: sz, minWidth: sz, borderRadius: "50%", background: "#C9A227", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, color: "#111", fontSize: 16, flexShrink: 0 }}><span>{initials || "?"}</span></div>;
}
function PurposeIcon({ label, active }) {
  const s = { fill: "none", stroke: active ? "#C9A227" : "#111", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" };
  const common = { width: 36, height: 36, viewBox: "0 0 24 24" };
  if (label === "Airport Pickup") return (<svg {...common}><g {...s}><path d="M2 12l20-8-6 20-3-7-11-5z" /><path d="M11 17l2-5" /></g></svg>);
  if (label === "Airport Drop-off") return (<svg {...common}><g {...s}><path d="M2 12l20-8-6 20-3-7-11-5z" /><path d="M2 20h20" /></g></svg>);
  if (label === "Wedding") return (<svg {...common}><g {...s}><circle cx="9" cy="14" r="5" /><circle cx="15" cy="14" r="5" /><path d="M9 9l1.5-2.5L12 5l1.5 1.5L15 9" /><circle cx="12" cy="4" r="1.2" /></g></svg>);
  if (label === "Outing") return (<svg {...common}><g {...s}><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.5 5.5l2 2M16.5 16.5l2 2M18.5 5.5l-2 2M7.5 16.5l-2 2" /><path d="M8 15a4 4 0 0 1 8 0" /><path d="M6 19h12" /></g></svg>);
  if (label === "Business Meeting") return (<svg {...common}><g {...s}><rect x="3" y="7" width="18" height="12" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><path d="M3 12h18" /><path d="M12 11v3" /></g></svg>);
  if (label === "Event / Party") return (<svg {...common}><g {...s}><path d="M4 20l10-10" /><path d="M14 10l3-1 1 3-3 1z" /><path d="M12 3v2M18 5l-1 2M20 9l-2 1M6 4l1 2M3 8l2 1" /><circle cx="18" cy="15" r="1" /><circle cx="20" cy="19" r="1" /><circle cx="15" cy="20" r="1" /></g></svg>);
  if (label === "VIP / Security") return (<svg {...common}><g {...s}><path d="M12 2l7 3v6c0 5-3.5 8-7 10-3.5-2-7-5-7-10V5z" /><path d="M12 7l1.2 2.4 2.6.4-1.9 1.8.5 2.6L12 13l-2.4 1.2.5-2.6L8.2 9.8l2.6-.4z" /></g></svg>);
  if (label === "Church / Mosque") return (<svg {...common}><g {...s}><path d="M4 21h16M6 21V9l6-5 6 5v12" /><path d="M12 4v3" /><path d="M9 21v-6h6v6" /><path d="M12 9v2" /><circle cx="12" cy="7" r="1" /></g></svg>);
  if (label === "Photoshoot") return (<svg {...common}><g {...s}><rect x="2" y="6" width="20" height="14" rx="2" /><circle cx="12" cy="13" r="4" /><circle cx="12" cy="13" r="1.2" /><path d="M8 6l1-2h6l1 2" /></g></svg>);
  return null;
}
const belongsTo = (row, comp) => {
  if (!row || !comp) return false;
  const rc = norm(comp.company_code); const re = norm(comp.owner_email);
  const oc = norm(row.company_code); const oe = norm(row.owner_email);
  if (rc && oc === rc) return true;
  if (re && oe === re) return true;
  return false;
};
const mapDriverRow = (x, cars) => {
  const safeCars = Array.isArray(cars) ? cars : [];
  const carRow = safeCars.find(cc => norm(cc?.driver) === norm(x?.name));
  return { ...x, initials: (x?.name || "?").split(" ").map(y => y[0]).join("").slice(0, 2).toUpperCase(),
    car: carRow ? `Prado ${carRow.year || ""} • ${carRow.plate || ""}` : (x?.car || "Land Cruiser Prado"),
    plate: carRow?.plate || x?.plate || "", status: x?.status || "Available", eta: "—",
    carImg: carRow?.photo || FALLBACK_IMG, carPhoto: carRow?.photo || "", carYear: carRow?.year || "", carId: carRow?.id || null };
};
const DARK = { background: "#fff", color: "#111" };
const DARK_INPUT = { background: "#fff", color: "#111", border: "1px solid #C9A227" };
class ErrorBoundary extends React.Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(e) { return { err: e }; }
  render() {
    if (this.state.err) return <div style={{ padding: 20, background: "#fff", color: "#111", minHeight: "100vh" }}><h2>Something went wrong</h2><pre style={{ background: "#F5EFE0", padding: 12, borderRadius: 10, fontSize: 12, whiteSpace: "pre-wrap" }}>{String(this.state.err?.message || this.state.err)}</pre><button onClick={() => { this.setState({ err: null }); window.location.reload(); }} style={{ background: "#C9A227", border: 0, padding: 12, borderRadius: 10 }}>Reload</button></div>;
    return this.props.children;
  }
}
function AppInner() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [step, setStep] = useState("auth");
  const [authView, setAuthView] = useState("landing");
  const [authChecked, setAuthChecked] = useState(false);
  const [authError, setAuthError] = useState("");
  const [user, setUser] = useState({ name: "", phone: "", email: "" });
  const [loginId, setLoginId] = useState(""); const [loginPass, setLoginPass] = useState("");
  const [signupPhone, setSignupPhone] = useState(""); const [signupEmail, setSignupEmail] = useState(""); const [signupPass, setSignupPass] = useState(""); const [otp, setOtp] = useState("");
  const [editName, setEditName] = useState(""); const [editPhone, setEditPhone] = useState(""); const [editEmail, setEditEmail] = useState("");
  const [company, setCompany] = useState(null); const [realCompany, setRealCompany] = useState(null);
  const [allCompanies, setAllCompanies] = useState([]);
  const [allCars, setAllCars] = useState([]); const [allDrivers, setAllDrivers] = useState([]);
  const [realCars, setRealCars] = useState([]); const [realDrivers, setRealDrivers] = useState([]);
  const [driver, setDriver] = useState(null);
  const [trip, setTrip] = useState(TRIP_TYPES[0]);
  const [purpose, setPurpose] = useState("Business Meeting");
  const [pickupText, setPickupText] = useState("Lekki Phase 1, Lagos");
  const [destText, setDestText] = useState("");
  const [userLoc, setUserLoc] = useState({ name: "Lekki Phase 1, Lagos", lat: 6.4474, lng: 3.4726, isGPS: false, shared: false });
  const [locStatus, setLocStatus] = useState("idle"); const [locLoading, setLocLoading] = useState(false);
  const [payment] = useState(PAYMENTS[0]); const [paying, setPaying] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [supaBooking, setSupaBooking] = useState(null);
  const [driverLive, setDriverLive] = useState(null); const [driverTrail, setDriverTrail] = useState([]);
  const [gpsStatus, setGpsStatus] = useState("waiting"); const [eta, setEta] = useState(null); const [arrived, setArrived] = useState(false);
  const [notifications, setNotifications] = useState([]); const [toast, setToast] = useState("");
  const [messages, setMessages] = useState([]); const [msgInput, setMsgInput] = useState("");
  const [chatOpen, setChatOpen] = useState(false); const [callOpen, setCallOpen] = useState(false); const [callSec, setCallSec] = useState(0);
  const [settings, setSettings] = useState({ notif: true, loc: true });
  const toastTimer = useRef(null); const welcomeTimer = useRef(null); const chatEndRef = useRef(null);
  const userLocRef = useRef(userLoc); userLocRef.current = userLoc;
  const pickupTextRef = useRef(pickupText); pickupTextRef.current = pickupText;
  const arrivedRef = useRef(arrived); arrivedRef.current = arrived;
  const supaBookingRef = useRef(null); supaBookingRef.current = supaBooking;
  const showToast = (t) => { if (toastTimer.current) clearTimeout(toastTimer.current); setToast(t); toastTimer.current = setTimeout(() => setToast(""), 3200); };
  const fmt = (n) => "₦" + (Number(n) || 0).toLocaleString();
  const getPrice = () => {
    const comp = company || realCompany; if (!comp) return 0;
    const prices = comp.prices || {};
    if (trip.id === "single") return Number(comp.single ?? prices.single ?? 0) || 0;
    if (trip.id === "six") return Number(comp.six ?? prices.six ?? 0) || 0;
    if (trip.id === "twelve") return Number(comp.twelve ?? prices.twelve ?? 0) || 0;
    if (trip.id === "airport") return Number(comp.airport ?? prices.airport ?? comp.single ?? prices.single ?? 0) || 0;
    return Number(comp.single ?? prices.single ?? 0) || 0;
  };
  const total = getPrice() + 5000;
  const unread = (notifications || []).filter(n => !n.read).length;
  const activeBooking = (bookings || [])[0] || null;
  const assignedDriver = supaBooking?.driver ? { name: supaBooking.driver, photo: supaBooking.driver_photo || "", phone: supaBooking.driver_phone || "", plate: supaBooking.driver_plate || "", car: supaBooking.driver_car || "Land Cruiser Prado", rating: "5.0" } : null;
  const displayDriver = assignedDriver || driver;
  const driverPhoto = assignedDriver?.photo || driver?.photo || "";
  const driverInitials = displayDriver ? (displayDriver.name || "?").split(" ").map(x => x[0]).join("").slice(0, 2).toUpperCase() : "??";
  const liveStatus = String(supaBooking?.status || "").toLowerCase();
  const isCompleted = liveStatus === "completed";
  const canTrack = ["assigned", "driver_assigned", "arrived", "in_progress"].includes(liveStatus);
  const distKm = driverLive && isValidCoord(driverLive.lat) ? haversineKm(driverLive.lat, driverLive.lng, userLoc.lat, userLoc.lng) : null;
  const destArea = AREAS.find(a => destText.toLowerCase().includes(a.name.toLowerCase()));
  const destCoord = destArea ? { lat: destArea.lat, lng: destArea.lng } : null;
  const trackingPhase = (liveStatus === "in_progress" || arrived) ? "to_destination" : "to_pickup";
  useEffect(() => { setMenuOpen(false); setNotifOpen(false); }, [step]);
  const goLiveTracking = () => {
    setMenuOpen(false);
    if (supaBooking?.id || canTrack) { setStep("tracking"); return; }
    if (bookings.length > 0) { setStep("waiting"); return; }
    showToast("No active trip yet — Book a Prado first"); setStep("home");
  };
  const goHelp = () => {
    setMenuOpen(false);
    const wa = cleanPhone(company?.whatsapp || company?.phone || "");
    const text = `Hello ${company?.name || "MY PRADO"}, I need help with my trip.`;
    if (wa) window.open(`https://wa.me/${wa}?text=${encodeURIComponent(text)}`, "_blank");
    else showToast("Company WhatsApp not set — Use Chat in Tracking");
  };
  const getDriverPhone = () => {
    if (assignedDriver?.phone) return assignedDriver.phone;
    if (driver?.phone) return driver.phone;
    if (supaBooking?.driver) {
      const found = (allDrivers || []).find(d => norm(d.name) === norm(supaBooking.driver)) || (realDrivers || []).find(d => norm(d.name) === norm(supaBooking.driver));
      if (found?.phone) return found.phone;
    }
    return "";
  };
  const callDriver = () => {
    const tel = formatTel(getDriverPhone());
    if (!tel) return showToast("Driver phone not yet assigned — Wait for Company to assign");
    const a = document.createElement("a"); a.href = `tel:${tel}`; a.style.display = "none"; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 500);
    setTimeout(() => { try { window.location.href = `tel:${tel}`; } catch {} }, 300);
  };
  const textDriver = () => {
    const wa = cleanPhone(getDriverPhone());
    if (!wa) return showToast("Driver phone not yet assigned");
    const msg = `Hello ${assignedDriver?.name || displayDriver?.name || "Driver"}, I am your rider for ${pickupText} → ${destText}.`;
    window.open(`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`, "_blank");
  };
  const shareTrip = async () => {
    const b = supaBooking || {};
    const text = `Track my Prado: ${displayDriver?.name || "Driver"} • ${displayDriver?.plate || ""} • Pickup: ${pickupText} → ${destText} • Ref: ${b.id || "—"} • Company: ${company?.name || ""}`;
    try { if (navigator.share) { await navigator.share({ title: "My Prado Trip", text }); return; } } catch {}
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };
  const helpTrip = () => {
    const wa = cleanPhone(company?.whatsapp || company?.phone || "");
    const text = `Help! My trip ${supaBooking?.id || ""} — Driver: ${displayDriver?.name || ""} • Pickup: ${pickupText} → ${destText}`;
    if (wa) window.open(`https://wa.me/${wa}?text=${encodeURIComponent(text)}`, "_blank");
    else showToast("Company WhatsApp not set — Call driver instead");
  };
  const cancelTrip = async () => {
    if (!supaBooking?.id) { setStep("home"); return; }
    if (!window.confirm("Cancel this trip? Company go see am.")) return;
    if (!supabase) return;
    const { error } = await supabase.from("bookings").update({ status: "cancelled" }).eq("id", supaBooking.id);
    if (error) return showToast("Cancel failed: " + error.message);
    setSupaBooking({ ...supaBooking, status: "cancelled" }); setStep("home"); showToast("Trip cancelled");
  };
  useEffect(() => {
    const saved = localStorage.getItem("myprado_rider_user");
    if (saved) { try { const u = JSON.parse(saved); if (u && (u.phone || u.email)) { setUser(u); setEditName(u.name || ""); setEditPhone(u.phone || ""); setEditEmail(u.email || ""); setStep("home"); } else setStep("auth"); } catch { setStep("auth"); } }
    else { setStep("auth"); setAuthView("landing"); }
    setAuthChecked(true);
  }, []);
  const loadReal = async () => {
    if (!supabase) return;
    try {
      const [s, c, d] = await Promise.all([supabase.from("settings").select("*").order("id"), supabase.from("cars").select("*").order("id"), supabase.from("drivers").select("*").order("id")]);
      const cars = Array.isArray(c.data) ? c.data : []; const drivers = Array.isArray(d.data) ? d.data : [];
      setAllCars(cars); setAllDrivers(drivers);
      const comps = (Array.isArray(s.data) ? s.data : []).filter(x => x && x.company_name && String(x.company_name).trim() !== "").map(x => {
        const myCars = cars.filter(cc => belongsTo(cc, x)); const myDrivers = drivers.filter(dd => belongsTo(dd, x));
        return { ...x, name: x.company_name || "MY PRADO", handle: x.handle || "", area: x.area || "Lekki", rating: "4.9", trips: `${myCars.length} Prados`, desc: x.bio || "Best Rides • Best Deals • 24/7 Services • Prado only", img: (myCars[0]?.photo) || FALLBACK_IMG, logoText: (x.company_name || "M")[0], prices: { single: x.single, six: x.six, twelve: x.twelve, airport: x.airport }, _cars: myCars, _drivers: myDrivers };
      });
      setAllCompanies(comps);
      if (comps.length === 0) { setRealCompany(null); setCompany(null); setRealCars([]); setRealDrivers([]); return; }
      setCompany(prev => {
        if (prev && norm(prev.company_code)) { const still = comps.find(cc => norm(cc.company_code) === norm(prev.company_code)); if (still) return still; }
        if (prev && norm(prev.owner_email)) { const byEmail = comps.find(cc => norm(cc.owner_email) === norm(prev.owner_email)); if (byEmail) return byEmail; }
        return comps[0];
      });
      setRealCompany(comps[0]); const first = comps[0]; setRealCars(first._cars || []); setRealDrivers((first._drivers || []).map(x => mapDriverRow(x, first._cars || [])));
    } catch (e) { console.log("loadReal failed", e); }
  };
  const selectCompany = (comp) => {
    if (!comp) return;
    setCompany(comp); setRealCompany(comp);
    setDriver(null);
    const myCars = (allCars || []).filter(cc => belongsTo(cc, comp));
    const mapped = (allDrivers || []).filter(dd => belongsTo(dd, comp)).map(x => mapDriverRow(x, myCars));
    setRealCars(myCars); setRealDrivers(mapped);
    setStep("companyDetail");
  };
  useEffect(() => { loadReal(); }, []);
  useEffect(() => {
    if (!supabase) return;
    const ch = supabase.channel("rider-live").on("postgres_changes", { event: "*", schema: "public", table: "settings" }, loadReal).on("postgres_changes", { event: "*", schema: "public", table: "cars" }, loadReal).on("postgres_changes", { event: "*", schema: "public", table: "drivers" }, loadReal).subscribe();
    return () => { try { supabase.removeChannel(ch); } catch {} };
  }, []);
  const useMyLocation = () => {
    if (!navigator.geolocation) { setLocStatus("denied"); return; }
    setLocStatus("locating"); setLocLoading(true); setPickupText("Locating you...");
    navigator.geolocation.getCurrentPosition((pos) => {
      const lat = pos.coords.latitude, lng = pos.coords.longitude;
      const nearest = AREAS.reduce((a, b) => (Math.hypot(lat - a.lat, lng - a.lng) < Math.hypot(lat - b.lat, lng - b.lng) ? a : b));
      const name = `My Location • ${nearest.name}, Lagos`;
      setUserLoc({ name, lat, lng, isGPS: true, shared: true }); setPickupText(name); setLocStatus("connected"); setLocLoading(false); showToast("Location set");
    }, () => { setLocStatus("denied"); setLocLoading(false); setUserLoc({ name: "Lekki Phase 1, Lagos", lat: 6.4474, lng: 3.4726, isGPS: false, shared: false }); setPickupText("Lekki Phase 1, Lagos"); showToast("Location blocked — Tap Allow, then retry"); }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
  };
  useEffect(() => {
    if (!navigator.geolocation) return;
    const watch = navigator.geolocation.watchPosition((pos) => {
      const lat = pos.coords.latitude, lng = pos.coords.longitude;
      const prev = userLocRef.current;
      if (prev && haversineKm(prev.lat, prev.lng, lat, lng) !== null && haversineKm(prev.lat, prev.lng, lat, lng) < 0.02) return;
      setUserLoc((p) => ({ ...p, lat, lng, isGPS: true, shared: true })); setLocStatus("connected");
      const b = supaBookingRef.current;
      if (b?.id && supabase) supabase.from("bookings").update({ pickup_lat: lat, pickup_lng: lng }).eq("id", b.id).then(() => {});
    }, () => {}, { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 });
    return () => navigator.geolocation.clearWatch(watch);
  }, []);
  useEffect(() => { if (authChecked && step === "home") useMyLocation(); }, [step, authChecked]);
  useEffect(() => { if (step === "welcome") { if (welcomeTimer.current) clearTimeout(welcomeTimer.current); welcomeTimer.current = setTimeout(() => setStep("home"), 2500); } return () => { if (welcomeTimer.current) clearTimeout(welcomeTimer.current); }; }, [step]);
  const updatePickup = (val) => { setPickupText(val); const found = AREAS.find((a) => String(val || "").toLowerCase().includes(a.name.toLowerCase())); if (found) setUserLoc({ name: val, lat: found.lat, lng: found.lng, isGPS: false, shared: true }); else setUserLoc((p) => ({ ...p, name: val, isGPS: false, shared: true })); };
  const pickArea = (a) => { setPickupText(a.name + ", Lagos"); setUserLoc({ name: a.name + ", Lagos", lat: a.lat, lng: a.lng, isGPS: false, shared: true }); };
  useEffect(() => {
    if (!supaBooking?.id || !supabase) return;
    setGpsStatus("waiting"); setDriverTrail([]);
    const ch = supabase.channel("rider-gps-" + supaBooking.id)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "bookings", filter: `id=eq.${supaBooking.id}` }, (p) => {
        const nw = p?.new || {}; setSupaBooking(nw);
        const st = String(nw.status || "").toLowerCase();
        if (st === "rejected" || st === "cancelled") { showToast("Company " + st + " your request"); setStep("waiting"); return; }
        if (st === "completed") { setArrived(false); setNotifications((n) => [{ id: Date.now(), title: "Trip completed ✓", text: "Trip completed — Thanks for riding with MY PRADO.", time: "Now", read: false }, ...n]); showToast("Trip completed ✓ — Thanks for riding"); setStep("tracking"); return; }
        if (st === "accepted") { setStep("waiting"); showToast("Company Accepted — Waiting for Driver to be Assigned"); return; }
        if (isValidCoord(nw.driver_lat) && isValidCoord(nw.driver_lng)) {
          const pos = { lat: Number(nw.driver_lat), lng: Number(nw.driver_lng), heading: nw.driver_heading || 0, updatedAt: Date.now(), name: nw.driver || "Driver" };
          setDriverLive(pos); setGpsStatus("live");
          setDriverTrail(prev => { const arr = Array.isArray(prev) ? prev : []; const last = arr[arr.length - 1]; if (last && haversineKm(last.lat, last.lng, pos.lat, pos.lng) !== null && haversineKm(last.lat, last.lng, pos.lat, pos.lng) < 0.02) return arr; return [...arr.slice(-100), pos]; });
          const curLoc = userLocRef.current || { lat: 6.4474, lng: 3.4726 }; const e = realEtaMin(pos.lat, pos.lng, curLoc.lat, curLoc.lng); setEta(e);
          if (e === 0 && !arrivedRef.current) { setArrived(true); setNotifications((n) => [{ id: Date.now(), title: "Driver has arrived", text: `${nw.driver || "Driver"} is outside at ${pickupTextRef.current}.`, time: "Now", read: false }, ...n]); showToast("Driver has arrived — Real GPS"); }
        }
        if (["assigned", "driver_assigned", "arrived", "in_progress"].includes(st)) {
          if (nw.driver) setDriver({ name: nw.driver, photo: nw.driver_photo || "", phone: nw.driver_phone || "", plate: nw.driver_plate || "", car: nw.driver_car || "Land Cruiser Prado", rating: "5.0", initials: String(nw.driver).split(" ").map(x => x[0]).join("").slice(0, 2).toUpperCase(), status: "On Trip", eta: "—", carImg: nw.driver_photo || FALLBACK_IMG });
          if (st === "arrived") setArrived(true);
          setStep("tracking");
          setNotifications((n) => [{ id: Date.now(), title: "Company Accepted • Driver Assigned", text: `${nw.driver || "Driver"} is coming to ${nw.pickup || ""}`, time: "Now", read: false }, ...n]);
          showToast("Company accepted! Driver assigned");
        }
      }).subscribe();
    return () => { try { supabase.removeChannel(ch); } catch {} };
  }, [supaBooking?.id]);
  useEffect(() => {
    if (!supabase || !supaBooking?.id) return;
    const iv = setInterval(async () => {
      const { data } = await supabase.from("bookings").select("*").eq("id", supaBooking.id).single();
      if (!data) return;
      if (String(data.status || "").toLowerCase() === "completed") { setSupaBooking(data); setArrived(false); setStep("tracking"); return; }
      setSupaBooking((prev) => { if (prev && prev.driver_lat === data.driver_lat && prev.driver_lng === data.driver_lng && prev.status === data.status) return prev; return data; });
      if (isValidCoord(data.driver_lat) && isValidCoord(data.driver_lng)) {
        const pos = { lat: Number(data.driver_lat), lng: Number(data.driver_lng), heading: data.driver_heading || 0, updatedAt: Date.now(), name: data.driver || "Driver" };
        setDriverLive(pos); setGpsStatus("live"); const curLoc = userLocRef.current || { lat: 6.4474, lng: 3.4726 }; setEta(realEtaMin(pos.lat, pos.lng, curLoc.lat, curLoc.lng));
        if (realEtaMin(pos.lat, pos.lng, curLoc.lat, curLoc.lng) === 0 && !arrivedRef.current) setArrived(true);
      }
    }, 5000);
    return () => clearInterval(iv);
  }, [supaBooking?.id]);
  useEffect(() => {
    if (!supabase || !supaBooking?.id) return;
    const loadMsgs = async () => { try { const { data } = await supabase.from("messages").select("*").eq("booking_id", String(supaBooking.id)).order("created_at", { ascending: true }); if (data) setMessages(data.map(m => ({ from: m.sender === "rider" ? "me" : "driver", text: m.text, time: "Now" }))); } catch {} };
    loadMsgs();
    const ch = supabase.channel("rider-chat-" + supaBooking.id).on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `booking_id=eq.${supaBooking.id}` }, (p) => { const m = p?.new; if (!m || m.sender === "rider") return; setMessages(prev => [...prev, { from: "driver", text: m.text, time: "Now" }]); setNotifications(prev => [{ id: Date.now(), title: `Message from ${m.sender_name || "Driver"}`, text: m.text, time: "Now", read: false }, ...prev]); }).subscribe();
    return () => { try { supabase.removeChannel(ch); } catch {} };
  }, [supaBooking?.id]);
  useEffect(() => {
    if (!supabase || !supaBooking?.id) return;
    const iv = setInterval(async () => { const { data } = await supabase.from("messages").select("*").eq("booking_id", String(supaBooking.id)).order("created_at", { ascending: true }); if (data) { const mapped = data.map(m => ({ from: m.sender === "rider" ? "me" : "driver", text: m.text, time: "Now" })); setMessages(prev => { if (prev.length === mapped.length) return prev; return mapped; }); } }, 3000);
    return () => clearInterval(iv);
  }, [supaBooking?.id]);
  useEffect(() => { if (!callOpen) return; const t = setInterval(() => setCallSec((s) => s + 1), 1000); return () => clearInterval(t); }, [callOpen]);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, chatOpen]);
  const goWelcome = () => { setAuthError(""); setStep("welcome"); };
  const doLogin = () => { if (!loginId.trim() || !loginPass.trim()) { setAuthError("Enter phone/email and password"); return; } const u = { name: user.name || "Rider", phone: loginId.includes("@") ? user.phone : loginId, email: loginId.includes("@") ? loginId : user.email }; setUser(u); setEditName(u.name); setEditPhone(u.phone); setEditEmail(u.email); localStorage.setItem("myprado_rider_user", JSON.stringify(u)); goWelcome(); };
  const doSignupSendOtp = () => { if (!signupPhone.trim() || !signupEmail.trim() || !signupPass.trim()) { setAuthError("Enter phone, email and password"); return; } setAuthError(""); setAuthView("otp"); showToast(`OTP sent to WhatsApp ${signupPhone} — Demo: 1234`); };
  const doVerifyOtp = () => { if (otp !== "1234") { setAuthError("Wrong OTP — Try 1234 for demo"); return; } const u = { name: "Terrence Williams", phone: signupPhone, email: signupEmail }; setUser(u); setEditName(u.name); setEditPhone(u.phone); setEditEmail(u.email); localStorage.setItem("myprado_rider_user", JSON.stringify(u)); goWelcome(); };
  const goAuth = (view) => { setAuthView(view); setAuthError(""); setOtp(""); };
  const confirmBooking = async () => {
    if (!destText.trim()) { showToast("Enter destination on Confirm screen"); setStep("confirm"); return; }
    const bookingCompany = company || realCompany;
    if (!bookingCompany) { showToast("Company not loaded yet — Pull to refresh"); return; }
    if (!supabase) { showToast("Supabase not connected — Add VITE_SUPABASE_URL + KEY in Vercel"); return; }
    if (!driver) { showToast("Select a driver first"); setStep("companyDetail"); return; }
    const riderPhone = user.phone || editPhone || signupPhone || "";
    const payload = { pickup: pickupText, destination: destText, amount: total, rider_name: user.name || "Rider", phone: riderPhone, rider_phone: riderPhone, pickup_lat: userLoc.lat, pickup_lng: userLoc.lng, trip_type: trip.label, purpose, payment_method: "Pay to Company's Paystack", status: "pending", company_code: bookingCompany.company_code || null, owner_email: bookingCompany.owner_email || null,
      driver: driver.name || "", driver_photo: driver.photo || "", driver_phone: driver.phone || "", driver_plate: driver.plate || "", driver_car: driver.car || "Land Cruiser Prado",
      requested_driver: driver.name || "", driver_lat: null, driver_lng: null };
    const { data, error } = await supabase.from("bookings").insert(payload).select().single();
    if (error) { showToast("Booking failed: " + error.message); return; }
    const b = { id: data.id, company: bookingCompany.name, driver: driver.name || "", driverInitials, plate: driver.plate || "", pickup: pickupText, destination: destText, trip: trip.label, purpose, total, img: driver.carPhoto || bookingCompany.img, payment: "Pay to Company's Paystack" };
    setBookings([b, ...(bookings || [])]); setSupaBooking(data); localStorage.setItem("myprado_booking_id", data.id);
    setDriverLive(null); setDriverTrail([]); setEta(null); setArrived(false); setGpsStatus("waiting"); setMessages([]);
    setNotifications((n) => [{ id: Date.now(), title: "Payment received — Waiting for Company", text: `₦${total.toLocaleString()} paid via Pay to Company's Paystack. Company will confirm.`, time: "Now", read: false }, ...n]);
    setStep("waiting"); showToast("Payment received — Waiting for Company to Accept");
  };
  const payNow = () => { if (paying) return; setPaying(true); setTimeout(async () => { setPaying(false); await confirmBooking(); }, 1200); };
  const sendMsg = async () => {
    if (!msgInput.trim()) return;
    const text = msgInput.trim(); setMsgInput(""); setMessages(prev => [...prev, { from: "me", text, time: "Now" }]);
    if (!supabase || !supaBooking?.id) { showToast("No booking ID — chat has nowhere to go"); return; }
    const { error } = await supabase.from("messages").insert({ booking_id: String(supaBooking.id), sender: "rider", sender_name: user.name || "Rider", text });
    if (error) showToast("Chat failed: " + error.message);
  };
  const openNotif = () => { setNotifOpen(true); setNotifications((prev) => (prev || []).map((n) => ({ ...n, read: true }))); };
  const toggleSetting = (k) => setSettings((s) => ({ ...s, [k]: !s[k] }));
  const saveProfile = () => { const u = { ...user, name: editName, phone: editPhone || user.phone, email: editEmail || user.email }; setUser(u); localStorage.setItem("myprado_rider_user", JSON.stringify(u)); showToast("Profile saved"); };
  const logout = () => { localStorage.removeItem("myprado_rider_user"); setMenuOpen(false); setStep("auth"); setAuthView("landing"); showToast("Logged out"); };
  const refreshWaitingStatus = async () => {
    if (!supabase || !supaBooking?.id) { showToast("No booking yet"); return; }
    const { data } = await supabase.from("bookings").select("*").eq("id", supaBooking.id).single();
    if (data) {
      setSupaBooking(data); const st = String(data.status || "").toLowerCase();
      if (st === "completed") { setArrived(false); setStep("tracking"); showToast("Trip completed ✓"); return; }
      if (st === "accepted") { setStep("waiting"); showToast("Company Accepted — Waiting for Driver to be Assigned"); return; }
      if (["assigned", "driver_assigned", "arrived", "in_progress"].includes(st)) {
        if (data.driver) setDriver({ name: data.driver, photo: data.driver_photo || "", phone: data.driver_phone || "", plate: data.driver_plate || "", car: data.driver_car || "Land Cruiser Prado", rating: "5.0" });
        if (isValidCoord(data.driver_lat) && isValidCoord(data.driver_lng)) { const pos = { lat: Number(data.driver_lat), lng: Number(data.driver_lng), heading: data.driver_heading || 0, updatedAt: Date.now(), name: data.driver }; setDriverLive(pos); setGpsStatus("live"); setEta(realEtaMin(pos.lat, pos.lng, userLoc.lat, userLoc.lng)); }
        setStep("tracking"); showToast("Company accepted! Driver assigned");
      } else showToast("Still waiting — Status: " + st.toUpperCase());
    }
  };
  const safeArea = (c) => c?.area || "Lekki";
  const safeAreaUpper = (c) => safeArea(c).toUpperCase();
  const BrandLogo = ({ company: comp, size }) => (<div style={{ width: size === "lg" ? 56 : 44, height: size === "lg" ? 56 : 44, borderRadius: "50%", background: "#111", color: "#F5EFE0", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 20, flexShrink: 0 }}>{comp?.logoText || (comp?.name || "M")[0]}</div>);
  const BackTop = ({ onClick }) => (<button onClick={(e) => { e.stopPropagation(); onClick(); }} style={{ background: "#111", color: "#fff", border: 0, padding: "8px 14px", borderRadius: 20, fontWeight: 800, marginBottom: 12 }}>← Back</button>);
  const FullMenu = () => (
    <nav>
      <a onClick={() => { setStep("home"); setMenuOpen(false); }}>Home <span>›</span></a>
      <a onClick={() => { setStep("bookings"); setMenuOpen(false); }}>My Bookings <span>›</span></a>
      <a onClick={goLiveTracking}>Live Tracking <span>›</span></a>
      <a onClick={() => { setStep("settings"); setMenuOpen(false); }}>Settings <span>›</span></a>
      <a onClick={() => { setStep("about"); setMenuOpen(false); }}>About App <span>›</span></a>
      <a onClick={goHelp}>Help <span>›</span></a>
      <a onClick={logout}>Logout</a>
    </nav>
  );
    if (!authChecked) return <div className="app" style={{ paddingTop: 80, textAlign: "center" }}><b>MY PRADO</b><p style={{ fontSize: 12, color: "#888" }}>Loading...</p></div>;
  if (step === "auth") {
    if (authView === "landing") return (<div className="app authBlack authLanding" onClick={stop}><div className="authGlow" /><div className="authCenter"><div className="authLogoCenter"><span className="mySlide">MY</span><span className="pradoSlide">PRADO</span></div></div><div className="authButtonsSmall"><button className="authSmallBtn white fadeSlow d1" onClick={(e) => { e.stopPropagation(); goAuth("login"); }}>Login</button><button className="authSmallBtn outline fadeSlow d2" onClick={(e) => { e.stopPropagation(); goAuth("signup"); }}>Sign Up</button></div>{toast && <div className="toast toastBlack">{toast}</div>}</div>);
    if (authView === "login") return (<div className="app authBlack authPage" onClick={stop}><button className="authBack" onClick={(e) => { e.stopPropagation(); goAuth("landing"); }}>← Back</button><div className="authPageTop"><h2>Login</h2></div><div className="authFormPage" onClick={stop}><label>PHONE NUMBER OR EMAIL</label><input value={loginId} onChange={(e) => setLoginId(e.target.value)} onClick={stop} onFocus={stop} placeholder="080... or you@email.com" autoComplete="off" style={DARK_INPUT} /><label>PASSWORD</label><input type="password" value={loginPass} onChange={(e) => setLoginPass(e.target.value)} onClick={stop} onFocus={stop} placeholder="••••••••" autoComplete="off" style={DARK_INPUT} /><button className="forgotBlack" onClick={(e) => { e.stopPropagation(); showToast("Reset link sent"); }}>Forgot Password?</button>{authError && <p className="authErrorBlack">{authError}</p>}<button className="authBigBtn white" onClick={(e) => { e.stopPropagation(); doLogin(); }}>Login →</button><button className="authSwitch" onClick={(e) => { e.stopPropagation(); goAuth("signup"); }}>Don't have an account? <b>Sign Up</b></button></div>{toast && <div className="toast toastBlack">{toast}</div>}</div>);
    if (authView === "signup") return (<div className="app authBlack authPage" onClick={stop}><button className="authBack" onClick={(e) => { e.stopPropagation(); goAuth("landing"); }}>← Back</button><div className="authPageTop"><h2>Sign Up</h2></div><div className="authFormPage" onClick={stop}><label>PHONE NUMBER (WhatsApp)</label><input value={signupPhone} onChange={(e) => setSignupPhone(e.target.value)} onClick={stop} onFocus={stop} placeholder="080..." inputMode="tel" autoComplete="off" style={DARK_INPUT} /><label>EMAIL</label><input value={signupEmail} onChange={(e) => setSignupEmail(e.target.value)} onClick={stop} onFocus={stop} placeholder="you@email.com" inputMode="email" autoComplete="off" style={DARK_INPUT} /><label>PASSWORD</label><input type="password" value={signupPass} onChange={(e) => setSignupPass(e.target.value)} onClick={stop} onFocus={stop} placeholder="Create password" autoComplete="off" style={DARK_INPUT} />{authError && <p className="authErrorBlack">{authError}</p>}<button className="authBigBtn white" onClick={(e) => { e.stopPropagation(); doSignupSendOtp(); }}>Send OTP to WhatsApp →</button><button className="authSwitch" onClick={(e) => { e.stopPropagation(); goAuth("login"); }}>Already have an account? <b>Login</b></button></div>{toast && <div className="toast toastBlack">{toast}</div>}</div>);
    return (<div className="app authBlack authPage" onClick={stop}><button className="authBack" onClick={(e) => { e.stopPropagation(); goAuth("signup"); }}>← Back</button><div className="authPageTop"><h2>Verify OTP</h2></div><div className="authFormPage" onClick={stop}><label>ENTER OTP</label><input value={otp} onChange={(e) => setOtp(e.target.value)} onClick={stop} onFocus={stop} placeholder="1 2 3 4" maxLength={4} inputMode="numeric" className="otpInput" autoComplete="off" style={DARK_INPUT} />{authError && <p className="authErrorBlack">{authError}</p>}<button className="authBigBtn white" onClick={(e) => { e.stopPropagation(); doVerifyOtp(); }}>Verify OTP →</button><button className="authBigBtn outline" onClick={(e) => { e.stopPropagation(); showToast("OTP resent to WhatsApp"); }}>Resend OTP</button></div>{toast && <div className="toast toastBlack">{toast}</div>}</div>);
  }
  if (step === "welcome") return (<div className="welcomeBlackClean"><div className="welcomeGlow" /><div className="welcomeLogoClean"><span className="wMy">MY</span><span className="wPrado">PRADO</span></div></div>);
  if (step === "waiting") return (
    <div className="app"><header><button className="menuBtn" onClick={(e) => { e.stopPropagation(); setMenuOpen(true); }}>☰</button><div className="logo" style={{ color: "#111" }}>MY <span style={{ background: "#111", color: "#F5EFE0", padding: "3px 8px", borderRadius: "6px" }}>PRADO</span></div><button className="notifBtn" onClick={(e) => { e.stopPropagation(); openNotif(); }}>🔔{unread > 0 && <i>{unread}</i>}</button></header>
      <main className="page" style={{ textAlign: "center", ...DARK }}><div style={{ background: "#fff", border: "1px solid #E5DCC8", borderRadius: 16, padding: 22, marginTop: 12 }}><div style={{ fontSize: 28, letterSpacing: 4, color: "#111" }}>● ● ●</div><h2 style={{ color: "#111", margin: "10px 0 6px" }}>Payment Received</h2><p className="muted" style={{ color: "#111" }}>Waiting for Company to confirm payment...</p>
        <div style={{ textAlign: "left", background: "#F5EFE0", borderRadius: 10, padding: 12, margin: "12px 0", fontSize: 13, color: "#111" }}><div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}><span>Pickup</span><b>{pickupText}</b></div><div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}><span>Destination</span><b>{destText || "—"}</b></div><div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}><span>Company</span><b>{company?.name || "—"}</b></div><div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}><span>Driver Requested</span><b>{driver?.name || supaBooking?.driver || "—"}</b></div><div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}><span>Trip / Purpose</span><b>{trip.label} • {purpose}</b></div></div>
        {assignedDriver && <div style={{ textAlign: "left", background: "#111", color: "#F5EFE0", borderRadius: 10, padding: 12, margin: "12px 0", fontSize: 13 }}><b>Driver Assigned: {assignedDriver.name}</b><p style={{ margin: "6px 0 0" }}>Plate: {assignedDriver.plate || "—"} • Phone: {getDriverPhone() || "—"}</p><div style={{ display: "flex", gap: 8, marginTop: 10 }}><button onClick={(e) => { e.stopPropagation(); callDriver(); }} style={{ flex: 1, background: "#C9A227", border: 0, padding: 10, borderRadius: 10, fontWeight: 800 }}>Call Driver</button><button onClick={(e) => { e.stopPropagation(); textDriver(); }} style={{ flex: 1, background: "#F5EFE0", border: 0, padding: 10, borderRadius: 10, fontWeight: 800 }}>Text Driver</button></div></div>}
        <p style={{ fontSize: 12, color: "#666" }}>Tracking will appear automatically once Company assigns a driver and driver shares live location.</p>
        <button className="bookBtn" onClick={(e) => { e.stopPropagation(); refreshWaitingStatus(); }} style={{ marginTop: 10 }}>↻ Refresh Status — Check if Company Assigned</button>
        {canTrack && <button className="bookBtn" onClick={(e) => { e.stopPropagation(); setStep("tracking"); }} style={{ marginTop: 10, background: "#111" }}>Driver Assigned → Go to Tracking</button>}
        <button className="bookBtn" onClick={(e) => { e.stopPropagation(); cancelTrip(); }} style={{ marginTop: 10, background: "#7F1D1D" }}>Cancel Trip</button>
      </div></main>
      {menuOpen && <div className="overlay" onClick={() => setMenuOpen(false)} />}<aside className={menuOpen ? "drawer open" : "drawer"}><button className="closeDrawer" onClick={() => setMenuOpen(false)}>✕</button><div className="profile"><div className="bigAvatar">{user.name ? user.name[0] : "R"}</div><b>{user.name || "Rider"}</b><small>{user.phone || "Guest"} • Lagos</small><small>{user.email}</small></div><FullMenu /></aside>{toast && <div className="toast">{toast}</div>}</div>
  );
  return (
    <div className="app">
      <header><button className="menuBtn" onClick={(e) => { e.stopPropagation(); setMenuOpen(true); }}>☰</button><div className="logo" style={{ color: "#111" }}>MY <span style={{ background: "#111", color: "#F5EFE0", padding: "3px 8px", borderRadius: "6px" }}>PRADO</span></div><button className="notifBtn" onClick={(e) => { e.stopPropagation(); openNotif(); }}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>{unread > 0 && <i>{unread}</i>}</button></header>
      {isCompleted && step === "tracking" && <div className="arrivedBanner" style={{ background: "#166534" }}><b>Trip Completed ✓</b> — Thanks for riding with MY PRADO.</div>}
      {arrived && !isCompleted && step === "tracking" && <div className="arrivedBanner"><b>Driver has arrived</b> — Your Prado is outside at {pickupText}</div>}
      {step === "home" && (<main className="homeMain"><StreetMap lat={userLoc.lat} lng={userLoc.lng} height={380}><div className="centerPin"><div className="pin" /></div></StreetMap><section className="bottomSheetHome" style={{ color: "#111" }}><div className="sheetHandle" /><p className="pickupLine" style={{ color: "#111" }}>● Pickup: {pickupText}</p><h2 style={{ color: "#111" }}>Book Your Prado</h2>{!supabase && <p style={{ color: "#b00", fontSize: 12 }}>Supabase not connected — Add VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY in Vercel → Redeploy</p>}{allCompanies.length === 0 && supabase && <p style={{ fontSize: 12, color: "#666" }}>Loading companies... If this stays, create company in Dashboard first.</p>}{allCompanies.length > 0 && <p style={{ fontSize: 12, color: "#666" }}>{allCompanies.length} Companies • Tap Book to choose yours</p>}<div className="chips">{AREAS.map((a) => (<button key={a.name} className={pickupText.includes(a.name) ? "active" : ""} onClick={(e) => { e.stopPropagation(); pickArea(a); }}>{a.name}</button>))}</div><div className="pickupOneTab"><label style={{ color: "#111" }}>PICKUP LOCATION</label><div className={`pickupInputWrap ${locStatus}`}><span className="pickupDot">●</span><input value={pickupText} onChange={(e) => updatePickup(e.target.value)} onClick={stop} placeholder="Enter pickup" autoComplete="off" style={DARK_INPUT} /><button className="myLocSmall" onClick={(e) => { e.stopPropagation(); useMyLocation(); }}>{locLoading ? "Locating..." : "My Location"}</button></div>{locStatus === "denied" && <button className="retryLoc" onClick={(e) => { e.stopPropagation(); useMyLocation(); }}>Retry — Allow Location</button>}</div><button className="bookBtn" onClick={(e) => { e.stopPropagation(); setStep("companies"); }}>Book Prado Now <span>→</span></button></section></main>)}
      {step === "companies" && (<main className="page" style={DARK}><BackTop onClick={() => setStep("home")} /><h2 className="pageTitle" style={DARK}>Choose a Company</h2><p className="muted" style={{ color: "#444" }}>All real companies from Dashboard. Tap one to see ONLY its drivers.</p>{allCompanies.length === 0 && <div className="empty" style={DARK}>No company yet. Create your company in Dashboard first, then refresh here.</div>}{(allCompanies || []).map((comp) => (<div key={comp.id} className="companyCard2026" onClick={(e) => { e.stopPropagation(); selectCompany(comp); }} style={{ background: "#fff", color: "#111" }}><div className="brandTop"><BrandLogo company={comp} /><div><b style={{ color: "#111" }}>{comp.name}</b><small style={{ color: "#666" }}>{comp.handle || ""} • {safeArea(comp)} • {comp.company_code || ""}</small></div><span className="chev">→</span></div><div className="pradoPhotoWrap"><img src={comp.img || FALLBACK_IMG} alt={comp.name} className="companyImgSmall" /><span className="pradoBadge">TOYOTA PRADO • {safeAreaUpper(comp)}</span></div><div className="cpBody" style={{ color: "#111" }}><small style={{ color: "#444" }}>★ {comp.rating || "4.9"} • {comp.trips}</small><p style={{ color: "#444" }}>{comp.desc}</p></div></div>))}</main>)}
      {step === "companyDetail" && (
        <main className="page" style={DARK}><BackTop onClick={() => setStep("companies")} />
          <div className="brandTop large"><BrandLogo company={company} size="lg" /><div><h2 style={DARK}>{company.name}</h2><p className="muted" style={{ color: "#444" }}>{company.handle || ""} • {safeArea(company)} • ★ {company.rating || "4.9"} • {company.company_code || ""}</p><p className="muted" style={{ color: "#444" }}>{company.desc || ""}</p></div></div>
          <div className="pradoPhotoWrap"><img src={driver?.carPhoto || company.img || FALLBACK_IMG} alt={company.name} className="detailImg" /><span className="pradoBadge">TOYOTA PRADO • ONLY PRADO</span></div>
          <h3 className="secTitle" style={DARK}>Available Drivers ({company.name} only)</h3>
          {realDrivers.length === 0 && <p className="muted" style={{ color: "#444" }}>No drivers yet for {company.name} — Company is adding drivers.</p>}
          {(realDrivers || []).map((d) => (
            <div key={d.id} className={driver?.id === d.id ? "driverCard active" : "driverCard"} onClick={(e) => { e.stopPropagation(); setDriver(d); }} style={{ color: "#111", background: "#fff" }}>
              <DriverAvatar initials={d.initials} photo={d.photo} />
              <div className="cInfo"><b style={{ color: "#111" }}>{d.name} • ★ {d.rating || "5.0"}</b><small style={{ color: "#444" }}>{d.car || ""}</small><small style={{ color: "#444" }}>Plate: {d.plate || "—"}</small><span className={d.status === "Available" ? "statusGreen" : "statusAmber"}>{d.status || ""}</span></div>
              {d.carPhoto && <img src={d.carPhoto} alt="" style={{ width: 64, height: 48, objectFit: "cover", borderRadius: 8, flexShrink: 0 }} />}
              <span className="radio">{driver?.id === d.id ? "✓ Selected" : "Select"}</span>
            </div>
          ))}
          <button className="bookBtn" onClick={(e) => { e.stopPropagation(); if (!driver) return showToast("Select a driver first — tap one driver card"); setStep("trip"); }}>Pick Ride — {driver ? driver.name : "Select a driver first"} →</button>
        </main>
      )}
      {step === "trip" && (<main className="page" style={DARK}><BackTop onClick={() => setStep("companyDetail")} /><h2 className="pageTitle" style={DARK}>Trip Type</h2><p className="muted" style={{ color: "#444" }}>Driver: {driver?.name} • {driver?.car}</p>{TRIP_TYPES.map((t) => { const price = t.id === "single" ? company?.single : t.id === "six" ? company?.six : t.id === "twelve" ? company?.twelve : company?.airport; return (<div key={t.id} className={trip.id === t.id ? "payCard active" : "payCard"} onClick={(e) => { e.stopPropagation(); setTrip(t); }} style={{ color: "#111", background: "#fff" }}><div style={{ flex: 1 }}><b>{t.label}</b><small style={{ color: "#444", display: "block" }}>{t.desc}</small></div><b>{fmt(Number(price || 0))}</b></div>); })}<button className="bookBtn" onClick={(e) => { e.stopPropagation(); setStep("purpose"); }}>Continue — {trip.label} →</button></main>)}
      {step === "purpose" && (<main className="page" style={DARK}><BackTop onClick={() => setStep("trip")} /><h2 className="pageTitle" style={DARK}>What is this Prado for?</h2><p className="muted" style={{ color: "#444" }}>Tell {company?.name} how to prepare your Prado.</p><div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>{["Airport Pickup", "Airport Drop-off", "Wedding", "Outing", "Business Meeting", "Event / Party", "VIP / Security", "Church / Mosque", "Photoshoot"].map((p) => (<div key={p} onClick={(e) => { e.stopPropagation(); setPurpose(p); }} style={{ background: purpose === p ? "#111" : "#fff", color: purpose === p ? "#F5EFE0" : "#111", border: "1px solid #E5DCC8", borderRadius: 12, padding: 12, textAlign: "center", cursor: "pointer" }}><PurposeIcon label={p} active={purpose === p} /><div style={{ fontSize: 12, fontWeight: 700, marginTop: 6 }}>{p}</div></div>))}</div><button className="bookBtn" onClick={(e) => { e.stopPropagation(); setStep("confirm"); }} style={{ marginTop: 12 }}>Continue — {purpose} →</button></main>)}
      {step === "confirm" && (<main className="page" style={DARK}><BackTop onClick={() => setStep("purpose")} /><h2 className="pageTitle" style={DARK}>Confirm Booking</h2><div className="confirmCard" style={{ background: "#fff", color: "#111" }}><small style={{ color: "#666" }}>PICKUP — SHARED WITH DRIVER</small><b style={{ color: "#111" }}>{pickupText}</b><small style={{ color: "#666" }}>DESTINATION — TYPE IT HERE</small><input value={destText} onChange={(e) => setDestText(e.target.value)} onClick={stop} onFocus={stop} placeholder="Type destination, e.g. Victoria Island" autoComplete="off" style={{ width: "100%", padding: "12px", borderRadius: "10px", border: "1px solid #C9A227", background: "#fff", color: "#111", fontWeight: 700, fontSize: "14px", marginTop: "6px" }} /><div className="confirmDriver"><DriverAvatar initials={driverInitials} photo={driverPhoto} /><div><b style={{ color: "#111" }}>{displayDriver?.name || "Driver"} • ★ {displayDriver?.rating || "5.0"}</b><small style={{ color: "#444" }}>{displayDriver?.car || "Land Cruiser Prado"}</small><small style={{ color: "#444" }}>Plate: {displayDriver?.plate || "—"}</small></div><span className="amountBadge">{fmt(total)}</span></div><div className="confirmList" style={{ color: "#111" }}><div><span style={{ color: "#666" }}>Company</span><b style={{ color: "#111" }}>{company?.name}</b></div><div><span style={{ color: "#666" }}>Driver</span><b style={{ color: "#111" }}>{displayDriver?.name || "Select a driver"}</b></div><div><span style={{ color: "#666" }}>Trip Type</span><b style={{ color: "#111" }}>{trip.label}</b></div><div><span style={{ color: "#666" }}>Purpose</span><b style={{ color: "#111" }}>{purpose}</b></div><div><span style={{ color: "#666" }}>Pickup</span><b style={{ color: "#111" }}>{pickupText}</b></div><div><span style={{ color: "#666" }}>Destination</span><b style={{ color: "#111" }}>{destText || "— type above —"}</b></div><div className="totalRow"><span style={{ color: "#666" }}>Total</span><b style={{ color: "#111" }}>{fmt(total)}</b></div></div></div><button className="bookBtn" onClick={(e) => { e.stopPropagation(); setStep("payment"); }}>Continue to Payment • {fmt(total)} →</button></main>)}
      {step === "payment" && (<main className="page" style={DARK}><BackTop onClick={() => setStep("confirm")} /><h2 className="pageTitle" style={DARK}>Payment Method</h2><div className="paySummary" style={{ color: "#111" }}><div><small style={{ color: "#666" }}>{company?.name} • {displayDriver?.name} • {trip.label}</small><b style={{ color: "#111" }}>{pickupText} → {destText}</b><small style={{ color: "#666" }}>{purpose}</small></div><b className="payTotal" style={{ color: "#111" }}>{fmt(total)}</b></div>
        {(() => { const ps = demoPaystackFor(company); return (<div style={{ background: "#111", color: "#F5EFE0", padding: 16, borderRadius: 12, marginTop: 10 }}><b>Pay to {company?.name} via Paystack</b><p style={{ fontSize: 12, color: "#D8CFA8" }}>Bank: {ps.bank}</p><p style={{ fontSize: 13 }}>Account: <b>{ps.accountNumber}</b> • {ps.accountName}</p><p style={{ fontSize: 12 }}>Reference: {ps.referencePrefix}-{supaBooking?.id?.slice(-6) || "NEW"}</p><p style={{ fontSize: 12 }}>Amount: <b>{fmt(total)}</b></p><p style={{ fontSize: 11, color: "#aaa" }}>After you send, company go verify & accept. Then tracking go open. No other payment method.</p></div>); })()}
        <button className="bookBtn" onClick={(e) => { e.stopPropagation(); payNow(); }}>{paying ? "Processing..." : `Pay ${fmt(total)} • Pay to Company's Paystack →`}</button><p style={{ fontSize: 12, color: "#666", textAlign: "center", marginTop: 8 }}>After you pay, Company must accept + assign before tracking starts.</p></main>)}
      {step === "bookings" && (<main className="page" style={DARK}><BackTop onClick={() => setStep("home")} /><h2 className="pageTitle" style={DARK}>My Bookings</h2>{bookings.length === 0 && !supaBooking && <div className="empty" style={DARK}>No bookings yet. Book your first Prado.</div>}{supaBooking && <div style={{ background: "#F5EFE0", borderRadius: 12, padding: 14, marginBottom: 10 }}><b>Current Trip</b><p style={{ fontSize: 13, margin: "6px 0" }}>{pickupText} → {destText || "—"}</p><p style={{ fontSize: 12, color: "#666" }}>Driver: {displayDriver?.name || "—"} • {supaBooking.status || "pending"}</p><button className="bookBtn" onClick={() => setStep("tracking")}>Open Live Tracking →</button></div>}{(bookings || []).map((b, i) => (<div key={b.id || i} onClick={() => { if (supaBooking) setStep("tracking"); else setStep("waiting"); }} style={{ background: "#fff", border: "1px solid #E5DCC8", borderRadius: 12, padding: 14, marginBottom: 10, cursor: "pointer" }}><b>{b.pickup} → {b.destination}</b><p style={{ fontSize: 12, color: "#666", margin: "6px 0 0" }}>{b.driver} • {b.trip} • {fmt(b.total)}</p></div>))}<button className="bookBtn" onClick={() => setStep("companies")}>Book New Prado →</button></main>)}
      {step === "about" && (<main className="page" style={DARK}><BackTop onClick={() => setStep("home")} /><h2 className="pageTitle" style={DARK}>About App</h2><div style={{ background: "#111", color: "#F5EFE0", borderRadius: 16, padding: 20, textAlign: "center" }}><div style={{ fontSize: 28, fontWeight: 900 }}>MY <span style={{ background: "#C9A227", color: "#111", padding: "2px 8px", borderRadius: 6 }}>PRADO</span></div><p style={{ fontSize: 13, color: "#D8CFA8" }}>Prado only. Best rides. Best deals. 24/7.</p><p style={{ fontSize: 12, color: "#aaa" }}>Version 1.0 • Lagos, Nigeria</p></div><div style={{ background: "#fff", border: "1px solid #E5DCC8", borderRadius: 12, padding: 14, marginTop: 12, fontSize: 13, color: "#111" }}><p><b>What we do:</b> Book a Toyota Land Cruiser Prado from a real company, pick your driver, pay via Paystack, track live GPS.</p><p><b>Payment:</b> Pay to Company's Paystack only. No cash, no transfer outside Paystack.</p><p><b>Tracking:</b> Live GPS, ETA, Driver has arrived, Chat + Call driver inside app.</p></div><button className="bookBtn" onClick={goHelp} style={{ marginTop: 12 }}>Help / Support →</button></main>)}
      {step === "tracking" && (
        <main style={{ background: "#F5EFE0", padding: "0 12px 20px", minHeight: "100vh" }}>
          {isCompleted ? (
            <div style={{ background: "#166534", color: "#fff", borderRadius: 16, padding: 14, marginTop: 8, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 800, fontSize: 15, color: "#fff", marginTop: 4, lineHeight: 1.3 }}>Trip Completed ✓</div><div style={{ fontSize: 12, color: "#D8CFA8", marginTop: 2 }}>Your Prado trip is done. Thanks for riding.</div></div><span style={{ background: "#fff", color: "#166534", padding: "6px 10px", borderRadius: 20, fontSize: 11, fontWeight: 800, whiteSpace: "nowrap" }}>DONE</span></div>
          ) : arrived ? (
            <div style={{ background: "#111", color: "#F5EFE0", borderRadius: 16, padding: 14, marginTop: 8, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 800, fontSize: 15, color: "#fff", marginTop: 4, lineHeight: 1.3 }}>Driver has arrived</div><div style={{ fontSize: 12, color: "#D8CFA8", marginTop: 2 }}>Your Prado is outside at {pickupText}</div></div><span style={{ background: "#C9A227", color: "#111", padding: "6px 10px", borderRadius: 20, fontSize: 11, fontWeight: 800, whiteSpace: "nowrap" }}>ARRIVED</span></div>
          ) : (
            <div style={{ background: "#fff", border: "1px solid #E5DCC8", borderRadius: 16, padding: 14, marginTop: 8, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 800, fontSize: 15, color: "#111", lineHeight: 1.3 }}>{gpsStatus === "live" && eta !== null ? `Driver is on his way • ${eta} min • ${distKm !== null ? distKm.toFixed(1) + " km away" : ""}` : "Waiting for driver live location..."}</div></div><span style={{ background: gpsStatus === "live" ? "#22C55E" : "#444", color: gpsStatus === "live" ? "#111" : "#fff", padding: "6px 10px", borderRadius: 20, fontSize: 11, fontWeight: 800, whiteSpace: "nowrap" }}>{gpsStatus === "live" ? "LIVE GPS" : "WAITING GPS"}</span></div>
          )}
          <div style={{ marginTop: 12 }}><LiveMap rider={userLoc} driverPos={driverLive} trail={driverTrail} dest={destCoord} phase={trackingPhase} height={360} /></div>
          {!driverLive && !isCompleted && <div style={{ background: "#fff", border: "1px solid #E5DCC8", borderRadius: 12, padding: 12, marginTop: 10, fontSize: 13, textAlign: "center", color: "#111" }}>Driver has not shared live location yet. Keep this page open — map will appear automatically when driver opens Driver App and allows location.</div>}
          <div style={{ background: "#111", color: "#F5EFE0", borderRadius: 18, padding: 16, marginTop: 12, boxShadow: "0 10px 30px rgba(0,0,0,0.25)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}><DriverAvatar initials={driverInitials} photo={driverPhoto} /><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 800, fontSize: 16, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{displayDriver?.name || "Driver"} • ★ {displayDriver?.rating || "5.0"}</div><div style={{ fontSize: 12, color: "#D8CFA8", marginTop: 2 }}>{displayDriver?.car || "Land Cruiser Prado"}</div><div style={{ fontSize: 12, color: "#D8CFA8" }}>Plate: {assignedDriver?.plate || displayDriver?.plate || "—"}</div></div><div style={{ background: "#C9A227", color: "#111", padding: "8px 12px", borderRadius: 20, fontWeight: 800, fontSize: 13, whiteSpace: "nowrap", flexShrink: 0 }}>{isCompleted ? "DONE" : arrived ? "HERE" : eta !== null ? `${eta} min` : "—"}</div></div>
            <div style={{ height: 1, background: "rgba(245,239,224,0.15)", margin: "14px 0" }} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, fontSize: 12 }}><div style={{ background: "rgba(245,239,224,0.08)", borderRadius: 10, padding: 10 }}><div style={{ color: "#A99F7A", fontSize: 10, letterSpacing: 1 }}>COMPANY</div><div style={{ color: "#fff", fontWeight: 700, marginTop: 2 }}>{company?.name || "—"}</div></div><div style={{ background: "rgba(245,239,224,0.08)", borderRadius: 10, padding: 10 }}><div style={{ color: "#A99F7A", fontSize: 10, letterSpacing: 1 }}>TRIP • PURPOSE</div><div style={{ color: "#fff", fontWeight: 700, marginTop: 2 }}>{trip.label} • {purpose}</div></div><div style={{ background: "rgba(245,239,224,0.08)", borderRadius: 10, padding: 10 }}><div style={{ color: "#A99F7A", fontSize: 10, letterSpacing: 1 }}>PHONE</div><div style={{ color: "#fff", fontWeight: 700, marginTop: 2 }}>{getDriverPhone() || "—"}</div></div><div style={{ background: "rgba(245,239,224,0.08)", borderRadius: 10, padding: 10 }}><div style={{ color: "#A99F7A", fontSize: 10, letterSpacing: 1 }}>GPS</div><div style={{ color: gpsStatus === "live" ? "#7CFC9A" : "#C9A227", fontWeight: 700, marginTop: 2 }}>{gpsStatus === "live" ? `● LIVE • ${distKm !== null ? distKm.toFixed(1) + " km" : ""}` : "○ Waiting for GPS..."}</div></div></div>
            <div style={{ background: "#F5EFE0", color: "#111", borderRadius: 10, padding: 10, marginTop: 10, fontSize: 12 }}><div><b>Pickup:</b> {pickupText}</div><div style={{ marginTop: 4 }}><b>Drop-off:</b> {destText || "—"}</div><div style={{ marginTop: 6, display: "inline-flex", alignItems: "center", gap: 4, background: "#111", color: "#F5EFE0", padding: "4px 8px", borderRadius: 20, fontSize: 11, fontWeight: 700 }}>✓ Shared with driver</div></div>
            {!isCompleted && <div style={{ display: "flex", gap: 10, marginTop: 12 }}><button onClick={(e) => { e.stopPropagation(); setChatOpen(true); }} style={{ flex: 1, background: "#C9A227", color: "#111", border: 0, padding: 13, borderRadius: 12, fontWeight: 800, fontSize: 14 }}>💬 Chat Driver</button><button onClick={(e) => { e.stopPropagation(); callDriver(); }} style={{ flex: 1, background: "#F5EFE0", color: "#111", border: 0, padding: 13, borderRadius: 12, fontWeight: 800, fontSize: 14 }}>📞 Call Driver</button></div>}
            {!isCompleted && <button onClick={(e) => { e.stopPropagation(); textDriver(); }} style={{ width: "100%", marginTop: 8, background: "transparent", color: "#F5EFE0", border: "1px solid #C9A227", padding: 12, borderRadius: 12, fontWeight: 800, fontSize: 13 }}>WhatsApp Driver</button>}
            {isCompleted ? (
              <button onClick={(e) => { e.stopPropagation(); setStep("companies"); }} style={{ width: "100%", marginTop: 12, background: "#C9A227", color: "#111", border: 0, padding: 13, borderRadius: 12, fontWeight: 800, fontSize: 14 }}>Book New Prado →</button>
            ) : (
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                <button onClick={(e) => { e.stopPropagation(); shareTrip(); }} style={{ flex: 1, background: "rgba(245,239,224,0.12)", color: "#F5EFE0", border: 0, padding: 10, borderRadius: 10, fontSize: 12, fontWeight: 700 }}>Share Trip</button>
                <button onClick={(e) => { e.stopPropagation(); helpTrip(); }} style={{ flex: 1, background: "rgba(245,239,224,0.12)", color: "#F5EFE0", border: 0, padding: 10, borderRadius: 10, fontSize: 12, fontWeight: 700 }}>Help</button>
                <button onClick={(e) => { e.stopPropagation(); cancelTrip(); }} style={{ flex: 1, background: "#7F1D1D", color: "#fff", border: 0, padding: 10, borderRadius: 10, fontSize: 12, fontWeight: 700 }}>Cancel</button>
              </div>
            )}
          </div>
        </main>
      )}
      {step === "settings" && (<main className="page" style={{ background: "#fff", color: "#111" }}><BackTop onClick={() => setStep("home")} /><h2 className="pageTitle" style={{ color: "#111" }}>Settings</h2><div className="settingsCard" style={{ background: "#fff", color: "#111", border: "1px solid #E5DCC8" }}><h3 style={{ color: "#111" }}>Profile</h3><label style={{ color: "#111" }}>FULL NAME</label><input value={editName} onChange={(e) => setEditName(e.target.value)} onClick={stop} autoComplete="off" style={{ ...DARK_INPUT, width: "100%", padding: "12px", borderRadius: "10px", marginBottom: "10px" }} /><label style={{ color: "#111" }}>PHONE</label><input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} onClick={stop} autoComplete="off" style={{ ...DARK_INPUT, width: "100%", padding: "12px", borderRadius: "10px", marginBottom: "10px" }} /><label style={{ color: "#111" }}>EMAIL</label><input value={editEmail} onChange={(e) => setEditEmail(e.target.value)} onClick={stop} autoComplete="off" style={{ ...DARK_INPUT, width: "100%", padding: "12px", borderRadius: "10px", marginBottom: "10px" }} /><button className="bookBtn" onClick={(e) => { e.stopPropagation(); saveProfile(); }}>Save Profile</button><div style={{ marginTop: 16 }}><label><input type="checkbox" checked={settings.notif} onChange={() => toggleSetting("notif")} /> Notifications</label><br /><label><input type="checkbox" checked={settings.loc} onChange={() => toggleSetting("loc")} /> Location</label></div><button className="bookBtn" onClick={(e) => { e.stopPropagation(); logout(); }} style={{ marginTop: 16, background: "#7F1D1D" }}>Logout</button></div></main>)}
      {menuOpen && <div className="overlay" onClick={() => setMenuOpen(false)} />}
      <aside className={menuOpen ? "drawer open" : "drawer"}><button className="closeDrawer" onClick={() => setMenuOpen(false)}>✕</button><div className="profile"><div className="bigAvatar">{user.name ? user.name[0] : "R"}</div><b>{user.name || "Rider"}</b><small>{user.phone || "Guest"} • Lagos</small><small>{user.email}</small></div><FullMenu /></aside>
      {notifOpen && <div className="overlay" onClick={() => setNotifOpen(false)} style={{ zIndex: 9999, position: "fixed", inset: 0 }}><div className="notifSheet" onClick={stop} style={{ position: "relative", zIndex: 10000 }}><div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}><button onClick={(e) => { e.stopPropagation(); setNotifOpen(false); }} style={{ background: "#111", color: "#fff", border: 0, padding: "8px 14px", borderRadius: 20, fontWeight: 800, cursor: "pointer" }}>← Back</button><h3 style={{ margin: 0 }}>Notifications</h3><button onClick={() => setNotifOpen(false)} style={{ marginLeft: "auto", background: "none", border: 0, fontSize: 18, cursor: "pointer" }}>✕</button></div>{(notifications || []).length === 0 && <p style={{ fontSize: 13, color: "#666" }}>No notifications yet.</p>}{(notifications || []).map((n) => (<div key={n.id} style={{ borderBottom: "1px solid #eee", padding: "10px 0" }}><b style={{ fontSize: 13 }}>{n.title}</b><p style={{ fontSize: 12, color: "#666", margin: "4px 0 0" }}>{n.text}</p></div>))}<button className="bookBtn" onClick={() => setNotifOpen(false)}>Close</button></div></div>}
      {chatOpen && (
        <div style={{ position: "fixed", inset: 0, background: "#F5EFE0", zIndex: 9999, display: "flex", flexDirection: "column", maxWidth: 430, margin: "0 auto" }} onClick={stop}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: 12, background: "#fff", borderBottom: "1px solid #E5DCC8" }}>
            <button onClick={() => setChatOpen(false)} style={{ background: "#111", color: "#fff", border: 0, fontSize: 16, cursor: "pointer", padding: "10px 14px", borderRadius: 20, fontWeight: 800 }}>← Back</button>
            <div style={{ width: 36, height: 36, borderRadius: "50%", background: "#C9A227", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, color: "#111" }}>{(displayDriver?.name || "D")[0]}</div>
            <div style={{ flex: 1 }}><b style={{ color: "#111" }}>Chat — {displayDriver?.name || "Driver"}</b><div style={{ fontSize: 11, color: "#666" }}>Online • {trip.label} • {purpose}</div></div>
            <button onClick={() => setChatOpen(false)} style={{ background: "none", border: 0, fontSize: 18, cursor: "pointer", color: "#111" }}>✕</button>
          </div>
          <div style={{ flex: 1, overflowY: "auto", padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
            {messages.length === 0 && <p style={{ textAlign: "center", color: "#888", fontSize: 13, marginTop: 20 }}>No messages yet. Say hello to your driver.</p>}
            {messages.map((m, i) => (<div key={i} style={{ alignSelf: m.from === "me" ? "flex-end" : "flex-start", background: m.from === "me" ? "#111" : "#fff", color: m.from === "me" ? "#fff" : "#111", padding: "10px 12px", borderRadius: 14, border: "1px solid #E5DCC8", maxWidth: "80%", fontSize: 14 }}><div>{m.text}</div><div style={{ fontSize: 10, color: m.from === "me" ? "#D8CFA8" : "#888", marginTop: 4 }}>{m.time}</div></div>))}
            <div ref={chatEndRef} />
          </div>
          <div style={{ display: "flex", gap: 8, padding: 12, background: "#fff", borderTop: "1px solid #E5DCC8" }}>
            <input value={msgInput} onChange={(e) => setMsgInput(e.target.value)} onClick={stop} onKeyDown={(e) => e.key === "Enter" && sendMsg()} placeholder="Message driver..." style={{ flex: 1, padding: 12, borderRadius: 20, border: "1px solid #C9A227", background: "#fff", color: "#111" }} />
            <button onClick={(e) => { e.stopPropagation(); sendMsg(); }} style={{ background: "#111", color: "#fff", border: 0, padding: "12px 18px", borderRadius: 20, fontWeight: 800, cursor: "pointer" }}>Send</button>
          </div>
        </div>
      )}
      {callOpen && (<div className="overlay" onClick={() => setCallOpen(false)}><div className="chatSheet" onClick={stop} style={{ textAlign: "center" }}><DriverAvatar initials={driverInitials} photo={driverPhoto} size="lg" /><h3>{displayDriver?.name || "Driver"}</h3><p>{callSec}s • {getDriverPhone() || "—"}</p><button className="bookBtn" onClick={() => setCallOpen(false)} style={{ background: "#7F1D1D" }}>End Call</button></div></div>)}
      {toast && <div className="toast" style={{ position: "fixed", bottom: 90, left: 12, right: 12, zIndex: 200 }}>{toast}</div>}
    </div>
  );
}
export default function App() { return (<ErrorBoundary><AppInner /></ErrorBoundary>); }