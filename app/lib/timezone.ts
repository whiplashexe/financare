const FALLBACK = [
  'Asia/Jakarta',
  'Asia/Makassar',
  'Asia/Jayapura',
  'Asia/Singapore',
  'Asia/Kuala_Lumpur',
  'Asia/Bangkok',
  'Asia/Manila',
  'Asia/Hong_Kong',
  'Asia/Tokyo',
  'Asia/Seoul',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Australia/Sydney',
  'Australia/Perth',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'UTC',
];

export const listTimezones = () => {
  if (typeof Intl.supportedValuesOf === 'function') {
    const zones = Intl.supportedValuesOf('timeZone');
    if (zones.length) return zones.includes('UTC') ? zones : [...zones, 'UTC'];
  }
  return FALLBACK;
};

export const deviceTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export const filterTimezones = ({ zones, query }: { zones: string[]; query: string }) => {
  const needle = query.trim().toLowerCase().replace(/\s+/g, '_');
  if (!needle) return zones.slice(0, 30);
  return zones.filter((zone) => zone.toLowerCase().includes(needle)).slice(0, 30);
};
