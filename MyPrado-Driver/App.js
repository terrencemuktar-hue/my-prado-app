import { BOOKINGS } from './bookings';
// MY PRADO - DRIVER APP - v1.0
// For drivers of Prado companies. Separate app from Rider App.
// Flow: Login -> Dashboard -> New Booking -> Accept -> I'm Coming -> Arrived -> Start Trip -> Complete Trip

import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image, TextInput, Switch, Linking } from 'react-native';

const PRADO_WHITE = 'https://stimg.cardekho.com/images/car-images/930x620/Toyota/Toyota-Land-Cruiser-Prado/6322/Toyota_New-Land-Cruiser-Prado_WHITE-PEARL-CRYSTAL-SHINE_f1f2ed.jpg';

const DEMO_BOOKINGS = [
  { id: 1, rider: 'Adaeze O.', riderPhone: '+234 803 555 0101', pickup: 'Lekki Phase 1, Lagos', dropoff: 'Ikeja City Mall, Ikeja', service: '6 Hours', purpose: 'Outing', price: 150000, date: 'Now', status: 'New', payMethod: 'Card' },
  { id: 2, rider: 'Chidi E.', riderPhone: '+234 806 555 0202', pickup: 'Victoria Island', dropoff: 'Murtala Muhammed Airport', service: 'Airport Pickup', purpose: 'Airport Pickup', price: 150000, date: 'Today • 10:00 AM', status: 'New', payMethod: 'Bank Transfer' },
  { id: 3, rider: 'Funke A.', riderPhone: '+234 809 555 0303', pickup: 'Ikoyi', dropoff: 'Eko Hotel, Victoria Island', service: 'Single Trip', purpose: 'Wedding', price: 100000, date: 'Tomorrow • 02:00 PM', status: 'New', payMethod: 'Pay on Pickup' },
];

export default function DriverApp() {
  const [screen, setScreen] = useState('login');
  const [phone, setPhone] = useState('+234 803 111 2233');
  const [driverName, setDriverName] = useState('Tunde Adebayo');
  const [isOnline, setIsOnline] = useState(true);
  const [bookings, setBookings] = useState(DEMO_BOOKINGS);
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState(['login']);

  const go = (s) => { setHistory(h => [...h, s]); setScreen(s); };
  const goBack = () => { setHistory(h => { if (h.length <= 1) return h; const n = [...h]; n.pop(); setScreen(n[n.length - 1]); return n; }); };

  const updateStatus = (id, newStatus) => {
    setBookings(bookings.map(b => b.id === id ? { ...b, status: newStatus } : b));
    if (selected?.id === id) setSelected({ ...selected, status: newStatus });
    // TODO BACKEND: This is where Supabase updates Rider App in real time
    // supabase.from('bookings').update({ status: newStatus }).eq('id', id)
  };

  const todayEarnings = bookings.filter(b => b.status === 'Completed').reduce((sum, b) => sum + b.price, 0);
  const activeTrip = bookings.find(b => ['Accepted','Coming','Arrived','Trip Started'].includes(b.status));

  // LOGIN
  if (screen === 'login') return (
    <View style={styles.outer}><View style={styles.phone}><ScrollView style={styles.page}>
      <Text style={styles.logo}>MY PRADO</Text>
      <Text style={styles.subLogo}>DRIVER APP</Text>
      <Text style={styles.desc}>For Prado drivers. Accept bookings, drive, earn.</Text>
      <Text style={styles.label}>Driver Name</Text>
      <TextInput style={styles.input} value={driverName} onChangeText={setDriverName} placeholder="Your full name" />
      <Text style={styles.label}>Phone Number</Text>
      <TextInput style={styles.input} value={phone} onChangeText={setPhone} placeholder="+234 ..." keyboardType="phone-pad" />
      <Text style={styles.label}>Driver License Number</Text>
      <TextInput style={styles.input} placeholder="e.g. LAG-2020-88412" />
      <Text style={styles.label}>Company</Text>
      <TextInput style={styles.input} placeholder="e.g. LuxeWheel" value="LuxeWheel" />
      <TouchableOpacity style={styles.blackBtn} onPress={() => go('home')}><Text style={styles.whiteBtnText}>Login as Driver</Text></TouchableOpacity>
      <Text style={styles.smallCenter}>Your company must approve you before you can go online.</Text>
    </ScrollView></View></View>
  );

  // BOOKING DETAIL - THE MAIN DRIVER SCREEN
  if (screen === 'detail' && selected) return (
    <View style={styles.outer}><View style={styles.phone}><ScrollView style={styles.page}>
      <TouchableOpacity onPress={goBack}><Text style={styles.back}>‹ Back</Text></TouchableOpacity>
      <Text style={styles.pageTitle}>Booking #{selected.id}</Text>
      <Text style={[styles.statusBadge, { backgroundColor: selected.status === 'New' ? '#FEF3C7' : selected.status === 'Completed' ? '#D1FAE5' : selected.status === 'Cancelled' ? '#FEE2E2' : '#DBEAFE' }]}>{selected.status}</Text>
      <Image source={{ uri: PRADO_WHITE }} style={styles.carImg} />
      <View style={styles.card}>
        <Text style={styles.bold16}>{selected.rider}</Text>
        <Text style={styles.grey}>Phone: {selected.riderPhone}</Text>
        <Text style={styles.grey}>Service: {selected.service} • {selected.purpose}</Text>
        <Text style={styles.grey}>When: {selected.date}</Text>
        <Text style={styles.grey}>Pay: {selected.payMethod}</Text>
        <Text style={styles.total}>₦{selected.price.toLocaleString()}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.bold}>📍 Pickup</Text><Text style={styles.grey}>{selected.pickup}</Text>
        <Text style={[styles.bold, { marginTop: 10 }]}>🏁 Destination</Text><Text style={styles.grey}>{selected.dropoff}</Text>
      </View>
      <View style={styles.row}>
        <TouchableOpacity style={[styles.smallBtn, { flex: 1 }]} onPress={() => Linking.openURL(`tel:${selected.riderPhone}`)}><Text style={styles.smallBtnText}>Call Rider</Text></TouchableOpacity>
        <TouchableOpacity style={[styles.smallBtn, { flex: 1, backgroundColor: '#25D366' }]} onPress={() => Linking.openURL(`https://wa.me/${selected.riderPhone.replace(/\D/g,'')}`)}><Text style={styles.smallBtnText}>WhatsApp Rider</Text></TouchableOpacity>
      </View>

      {/* DRIVER ACTIONS - THIS IS WHAT UPDATES RIDER APP */}
      {selected.status === 'New' && <><TouchableOpacity style={styles.blackBtn} onPress={() => updateStatus(selected.id, 'Accepted')}><Text style={styles.whiteBtnText}>Accept Booking</Text></TouchableOpacity><TouchableOpacity style={styles.whiteBtn} onPress={() => updateStatus(selected.id, 'Cancelled')}><Text style={styles.blackBtnText}>Decline</Text></TouchableOpacity></>}
      {selected.status === 'Accepted' && <TouchableOpacity style={styles.blackBtn} onPress={() => updateStatus(selected.id, 'Coming')}><Text style={styles.whiteBtnText}>I'm Coming — Start Driving to Rider</Text></TouchableOpacity>}
      {selected.status === 'Coming' && <TouchableOpacity style={styles.blackBtn} onPress={() => updateStatus(selected.id, 'Arrived')}><Text style={styles.whiteBtnText}>I Have Arrived at Pickup</Text></TouchableOpacity>}
      {selected.status === 'Arrived' && <TouchableOpacity style={styles.blackBtn} onPress={() => updateStatus(selected.id, 'Trip Started')}><Text style={styles.whiteBtnText}>Start Trip</Text></TouchableOpacity>}
      {selected.status === 'Trip Started' && <TouchableOpacity style={styles.blackBtn} onPress={() => updateStatus(selected.id, 'Completed')}><Text style={styles.whiteBtnText}>Complete Trip — Collect Payment</Text></TouchableOpacity>}
      {selected.status === 'Completed' && <Text style={styles.success}>✓ Trip Completed. ₦{selected.price.toLocaleString()} earned.</Text>}
      {selected.status === 'Cancelled' && <Text style={styles.grey}>This booking was cancelled.</Text>}
    </ScrollView></View></View>
  );

  if (screen === 'earnings') return (
    <View style={styles.outer}><View style={styles.phone}><ScrollView style={styles.page}>
      <TouchableOpacity onPress={goBack}><Text style={styles.back}>‹ Back</Text></TouchableOpacity>
      <Text style={styles.pageTitle}>My Earnings</Text>
      <View style={styles.earnBox}><Text style={styles.grey}>Today</Text><Text style={styles.earnBig}>₦{todayEarnings.toLocaleString()}</Text><Text style={styles.grey}>{bookings.filter(b => b.status === 'Completed').length} completed trips</Text></View>
      {bookings.map(b => (
        <View key={b.id} style={styles.card}><Text style={styles.bold}>{b.rider} • {b.service}</Text><Text style={styles.grey}>{b.pickup} → {b.dropoff}</Text><Text style={styles.bold}>₦{b.price.toLocaleString()} • {b.status}</Text></View>
      ))}
      <TouchableOpacity style={styles.blackBtn} onPress={() => go('home')}><Text style={styles.whiteBtnText}>Back to Home</Text></TouchableOpacity>
    </ScrollView></View></View>
  );

  if (screen === 'profile') return (
    <View style={styles.outer}><View style={styles.phone}><ScrollView style={styles.page}>
      <TouchableOpacity onPress={goBack}><Text style={styles.back}>‹ Back</Text></TouchableOpacity>
      <Text style={styles.pageTitle}>Driver Profile</Text>
      <View style={styles.center}><View style={styles.avatar}><Text style={styles.avatarText}>TA</Text></View><Text style={styles.bold16}>{driverName}</Text><Text style={styles.grey}>{phone} • LuxeWheel</Text><Text style={styles.grey}>★ 4.9 • 312 trips • Prado 2023 • LND 452 XA</Text></View>
      <View style={styles.card}><Text style={styles.bold}>Vehicle</Text><Text style={styles.grey}>Toyota Land Cruiser Prado 2023 • White Pearl • 7 Seats</Text><Text style={styles.grey}>Plate: LND 452 XA</Text></View>
      <View style={styles.card}><Text style={styles.bold}>Documents</Text><Text style={styles.grey}>License: LAG-2020-88412 • Verified ✓</Text><Text style={styles.grey}>Insurance: Valid</Text></View>
      <TouchableOpacity style={styles.blackBtn} onPress={() => go('login')}><Text style={styles.whiteBtnText}>Logout</Text></TouchableOpacity>
    </ScrollView></View></View>
  );

  // HOME - DRIVER DASHBOARD
  return (
    <View style={styles.outer}><View style={styles.phone}><ScrollView style={{ flex: 1 }}>
      <View style={styles.top}>
        <Text style={styles.logoSmall}>MY PRADO <Text style={styles.driverTag}>DRIVER</Text></Text>
        <TouchableOpacity onPress={() => go('profile')}><View style={styles.avatarSmall}><Text style={styles.avatarTextSmall}>TA</Text></View></TouchableOpacity>
      </View>
      <View style={styles.page}>
        <Text style={styles.hello}>Hello, {driverName.split(' ')[0]}</Text>
        <View style={styles.onlineRow}><Text style={styles.bold}>You are {isOnline ? 'ONLINE 🟢' : 'OFFLINE 🔴'}</Text><Switch value={isOnline} onValueChange={setIsOnline} /></View>
        <Text style={styles.grey}>{isOnline ? 'You can receive new bookings.' : 'Go online to receive bookings.'}</Text>
        {activeTrip && <TouchableOpacity style={styles.activeBox} onPress={() => { setSelected(activeTrip); go('detail'); }}><Text style={styles.activeText}>🚙 Active Trip: {activeTrip.rider} • {activeTrip.status} — Tap to continue</Text></TouchableOpacity>}
        <View style={styles.statsRow}>
          <View style={styles.statBox}><Text style={styles.statNum}>₦{todayEarnings.toLocaleString()}</Text><Text style={styles.grey}>Today</Text></View>
          <View style={styles.statBox}><Text style={styles.statNum}>{bookings.filter(b => b.status === 'New').length}</Text><Text style={styles.grey}>New Requests</Text></View>
          <View style={styles.statBox}><Text style={styles.statNum}>{bookings.filter(b => b.status === 'Completed').length}</Text><Text style={styles.grey}>Completed</Text></View>
        </View>
        <View style={styles.rowBetween}><Text style={styles.sectionTitle}>Bookings</Text><TouchableOpacity onPress={() => go('earnings')}><Text style={styles.link}>Earnings →</Text></TouchableOpacity></View>
        {bookings.length === 0 && <Text style={styles.grey}>No bookings yet. Wait for a rider.</Text>}
        {bookings.map(b => (
          <TouchableOpacity key={b.id} style={styles.bookingCard} onPress={() => { setSelected(b); go('detail'); }}>
            <View style={styles.rowBetween}><Text style={styles.bold}>{b.rider}</Text><Text style={styles.statusText}>{b.status}</Text></View>
            <Text style={styles.grey}>{b.pickup} → {b.dropoff}</Text>
            <Text style={styles.grey}>{b.service} • {b.date}</Text>
            <View style={styles.rowBetween}><Text style={styles.bold}>₦{b.price.toLocaleString()}</Text><Text style={styles.link}>Open →</Text></View>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.bottomTabs}>
        <TouchableOpacity onPress={() => go('home')}><Text style={styles.bottomActive}>Home</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => go('earnings')}><Text>Earnings</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => go('profile')}><Text>Profile</Text></TouchableOpacity>
      </View>
    </ScrollView></View></View>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, backgroundColor: '#e8e8e8', alignItems: 'center', justifyContent: 'center' },
  phone: { width: '100%', maxWidth: 430, height: '100%', maxHeight: 900, backgroundColor: '#fff', overflow: 'hidden' },
  page: { flex: 1, padding: 20, paddingTop: 24 },
  logo: { fontSize: 30, fontWeight: '800', textAlign: 'center', letterSpacing: 1.2 }, subLogo: { fontSize: 14, fontWeight: '700', textAlign: 'center', color: '#666', letterSpacing: 3, marginTop: 4 },
  logoSmall: { fontSize: 20, fontWeight: '800' }, driverTag: { fontSize: 11, color: '#666', fontWeight: '700' },
  desc: { textAlign: 'center', color: '#666', fontSize: 13, marginVertical: 12, lineHeight: 18 },
  label: { fontWeight: '600', marginTop: 12, marginBottom: 6, fontSize: 13 }, input: { borderWidth: 1, borderColor: '#e8e8e8', borderRadius: 10, padding: 13, backgroundColor: '#fafafa' },
  blackBtn: { backgroundColor: '#111', padding: 15, borderRadius: 12, marginTop: 12 }, whiteBtnText: { color: '#fff', textAlign: 'center', fontWeight: '700', fontSize: 14 },
  whiteBtn: { borderWidth: 1, borderColor: '#111', padding: 15, borderRadius: 12, marginTop: 10 }, blackBtnText: { textAlign: 'center', fontWeight: '700' },
  smallCenter: { textAlign: 'center', color: '#888', fontSize: 12, marginTop: 10 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 14 },
  hello: { fontSize: 22, fontWeight: '800' }, bold: { fontWeight: '700' }, bold16: { fontWeight: '700', fontSize: 16 }, grey: { color: '#666', fontSize: 13 },
  onlineRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, backgroundColor: '#f7f7f7', padding: 12, borderRadius: 10 },
  activeBox: { backgroundColor: '#111', padding: 12, borderRadius: 10, marginTop: 12 }, activeText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  statsRow: { flexDirection: 'row', gap: 8, marginTop: 12 }, statBox: { flex: 1, borderWidth: 1, borderColor: '#eee', borderRadius: 12, padding: 12, alignItems: 'center' }, statNum: { fontSize: 16, fontWeight: '800' },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginVertical: 12 }, rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, link: { fontWeight: '700', fontSize: 13 },
  bookingCard: { borderWidth: 1, borderColor: '#eee', borderRadius: 12, padding: 14, marginBottom: 10 }, statusText: { fontWeight: '700', fontSize: 12 },
  back: { fontSize: 15, marginBottom: 10 }, pageTitle: { fontSize: 22, fontWeight: '800', marginBottom: 8 },
  statusBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, fontWeight: '700', fontSize: 12, marginBottom: 10, overflow: 'hidden' },
  carImg: { width: '100%', height: 170, borderRadius: 12, marginBottom: 12 },
  card: { borderWidth: 1, borderColor: '#eee', borderRadius: 12, padding: 14, marginBottom: 10 }, total: { fontWeight: '800', fontSize: 18, marginTop: 6 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  smallBtn: { backgroundColor: '#eee', padding: 11, borderRadius: 8, marginTop: 6 }, smallBtnText: { textAlign: 'center', fontWeight: '700', fontSize: 12 },
  success: { color: '#0a7a42', fontWeight: '700', marginTop: 12, textAlign: 'center' },
  earnBox: { borderWidth: 1, borderColor: '#eee', borderRadius: 12, padding: 16, marginBottom: 12 }, earnBig: { fontSize: 28, fontWeight: '800', marginVertical: 4 },
  center: { alignItems: 'center' }, avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#111', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }, avatarText: { color: '#fff', fontWeight: '700' },
  avatarSmall: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#111', alignItems: 'center', justifyContent: 'center' }, avatarTextSmall: { color: '#fff', fontWeight: '700', fontSize: 11 },
  bottomTabs: { flexDirection: 'row', justifyContent: 'space-around', padding: 14, borderTopWidth: 1, borderTopColor: '#eee' }, bottomActive: { fontWeight: '800' },
});