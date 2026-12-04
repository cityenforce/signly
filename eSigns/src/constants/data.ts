import suburbsJson from './suburbsData.json';

export const SUBURB_STREETS: Record<string, string[]> = suburbsJson;

export const CLIENTS = [
  'City of Greater Geelong',
  'City of Melbourne',
  'City of Melton',
  'Monash City Council',
  'Wyndham City Council',
];

export const STYPES = [
  'Parking Restrictions',
  'Road Rules / Safety signs',
];

export const RULES = [
  '1P',
  '1P Meter',
  '2P',
  '2P Meter',
  '3P',
  '3P Meter',
  '4P',
  '4P Meter',
  '1/2P',
  '1/4P',
  'Ticket',
  'Permit Zone',
  'No Parking',
  'No Stopping',
  'Loading Zone',
  'Bus Zone',
  'Taxi Zone',
  'Disabled Parking',
  'Other',
  'Custom',
];

export const ROAD = [
  'Speed Limit',
  'Give Way / Stop',
  'Other',
  'Custom',
];

export const SPEEDS = [
  '10',
  '20',
  '30',
  '40',
  '50',
  '60',
  '70',
  '80',
  '90',
  '100',
  '110',
];

export const ALLR = Array.from(new Set([...RULES, ...ROAD]));

export const getRulesForSignType = (type: string) => {
  return type === 'Road Rules / Safety signs' ? ROAD : RULES;
};

export const ARROW_OPTIONS = [
  { value: '', label: 'No arrow' },
  { value: '←', label: '← Left' },
  { value: '→', label: '→ Right' },
  { value: '↔', label: '↔ Both' },
  { value: '→ ←', label: '→ ← Left and right (facing each other)' },
];

export const DAYS = [
  'All days',
  'Mon–Fri',
  'Mon–Sat',
  'Sat–Sun',
  'All other times',
  'Select days',
  'School days only',
  'When flags displayed',
  'Custom',
];

export const TIMES = [
  'All times',
  '7am–6pm',
  '8am–6pm',
  '8am–5:30pm',
  '9am–5:30pm',
  '9am–5pm',
  '7am–7pm',
  '6pm–10pm',
  'Custom',
  'Custom text',
];

export const SIDES = [
  'North',
  'South',
  'East',
  'West',
  'Centre',
  'Odd',
  'Even',
];

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
