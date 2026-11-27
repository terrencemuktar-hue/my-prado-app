import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { BOOKINGS } from './bookings';
export default function CompanyApp() {
  const [bookings] = useState(BOOKINGS);
  const drivers = [
    { name: 'Tunde Adebayor', car: 'Prado 1 - LND-001', status: 'Online', trips: 12 },
    { name: 'Chinedu O.', car: 'Prado 2 - LND-002', status: 'On Trip', trips: 9 },
    { name: 'Musa K.', car: 'Prado 3 - LND-003', status: 'Online', trips: 15 },
    { name: 'Emeka N.', car: 'Prado 4 - LND-004', status: 'Offline', trips: 7 },
    { name: 'Ibrahim S.', car: 'Prado 5 - LND-005', status: 'Online', trips: 11 },
  ];
  const total = bookings.reduce((s,b)=>s+b.price,0);
  const companyCut = total * 0.2;
  const driverCut = total * 0.8;
  return (
    <ScrollView style={s.container}>
      <Text style={s.logo}>MyPrado - Company</Text>
      <Text style={s.sub}>LuxeWheel - 5 Prados - Lagos</Text>
      <View style={s.card}><Text style={s.big}>N{total.toLocaleString()}</Text><Text style={s.label}>Total Bookings Value</Text></View>
      <View style={s.card}><Text style={[s.big,{color:'#16a34a'}]}>N{companyCut.toLocaleString()}</Text><Text style={s.label}>Your Cut (20%)</Text></View>
      <View style={s.card}><Text style={s.big}>N{driverCut.toLocaleString()}</Text><Text style={s.label}>Drivers (80%)</Text></View>
      <Text style={s.title}>Fleet - 5 Prados</Text>
      {drivers.map((d,i)=>(
        <View key={i} style={s.row}><View><Text style={s.name}>{d.name}</Text><Text style={s.muted}>{d.car} - {d.trips} trips</Text></View><Text style={s.pill}>{d.status}</Text></View>
      ))}
      <Text style={s.title}>Bookings - {bookings.length}</Text>
      {bookings.map(b=>(
        <View key={b.id} style={s.row}><View style={{flex:1}}><Text style={s.name}>{b.id} - {b.riderName}</Text><Text style={s.muted}>{b.pickup} - {b.dropoff}</Text><Text style={s.muted}>{b.tripType} - {b.when}</Text></View><Text style={s.price}>N{b.price.toLocaleString()}</Text></View>
      ))}
      <TouchableOpacity style={s.btn}><Text style={s.btnText}>+ Add Driver / Prado</Text></TouchableOpacity>
    </ScrollView>
  );
}
const s = StyleSheet.create({
  container:{flex:1,backgroundColor:'#f8fafc',padding:20,paddingTop:50},
  logo:{fontSize:26,fontWeight:'800'}, sub:{color:'#64748b',marginBottom:16},
  card:{backgroundColor:'#fff',padding:16,borderRadius:14,marginBottom:10},
  big:{fontSize:22,fontWeight:'800'}, label:{color:'#64748b',marginTop:4},
  title:{fontSize:18,fontWeight:'800',marginTop:20,marginBottom:10},
  row:{backgroundColor:'#fff',padding:14,borderRadius:12,marginBottom:10,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  name:{fontWeight:'700',fontSize:15}, muted:{color:'#64748b',fontSize:12,marginTop:2},
  pill:{paddingHorizontal:10,paddingVertical:5,borderRadius:20,backgroundColor:'#dcfce7',fontWeight:'700',fontSize:12,overflow:'hidden'},
  price:{fontWeight:'800',fontSize:15}, btn:{backgroundColor:'#000',padding:16,borderRadius:12,marginTop:10,marginBottom:40,alignItems:'center'},
  btnText:{color:'#fff',fontWeight:'700'}
});
