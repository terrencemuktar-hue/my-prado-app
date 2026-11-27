// SHARED BOOKINGS - Must be identical in Rider + Driver + Company
export const BOOKINGS = [
  { id: 'BK-001', riderName: 'Adaeze O.', riderPhone: '+234 803 111 2233', pickup: 'Lekki Phase 1, Lagos', dropoff: 'Ikeja City Mall, Ikeja', tripType: '6 Hours', when: 'Now', price: 150000, driver: 'Tunde Adebayor', company: 'LuxeWheel', status: 'new' },
  { id: 'BK-002', riderName: 'Chidi E.', riderPhone: '+234 803 222 3344', pickup: 'Victoria Island', dropoff: 'Murtala Muhammed Airport', tripType: 'Airport Pickup', when: 'Today • 10:00 AM', price: 150000, driver: 'Tunde Adebayor', company: 'LuxeWheel', status: 'new' },
  { id: 'BK-003', riderName: 'Funke A.', riderPhone: '+234 803 333 4455', pickup: 'Ikoyi', dropoff: 'Eko Hotel, Victoria Island', tripType: 'Single Trip', when: 'Tomorrow • 02:00 PM', price: 100000, driver: 'Tunde Adebayor', company: 'LuxeWheel', status: 'new' },
];
export const STATUS_FLOW = ['new', 'accepted', 'arrived', 'completed'];
export const getDriverEarning = (price) => price * 0.8;
export const getCompanyEarning = (price) => price * 0.2;
