export type Day = {
  key: string;
  weekday: string;
  date: number;
  month: string;
};

const DAY_MS = 24 * 60 * 60 * 1000;

export const dayKeyOf = ({ date, timeZone }: { date: Date; timeZone?: string }) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);

export const fromKey = ({ key }: { key: string }) => {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
};

export const buildDays = ({
  today,
  past,
  future,
}: {
  today: string;
  past: number;
  future: number;
}): Day[] => {
  const count = past + future + 1;
  const end = fromKey({ key: today }).getTime() + future * DAY_MS;
  const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' });
  const month = new Intl.DateTimeFormat('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(end - (count - 1 - index) * DAY_MS);
    return {
      key: date.toISOString().slice(0, 10),
      weekday: weekday.format(date),
      date: date.getUTCDate(),
      month: month.format(date),
    };
  });
};

export const dayTitle = ({ key, today }: { key: string; today: string }) => {
  if (key === today) return 'Today';
  const date = fromKey({ key });
  if (key === new Date(fromKey({ key: today }).getTime() - DAY_MS).toISOString().slice(0, 10)) {
    return 'Yesterday';
  }
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(date);
};

export const formatDayKey = ({ key }: { key: string }) =>
  new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(fromKey({ key }));

export const daysUntil = ({ key, today }: { key: string; today: string }) =>
  Math.round((fromKey({ key }).getTime() - fromKey({ key: today }).getTime()) / DAY_MS);

export const dueLabel = ({ key, today }: { key: string; today: string }) => {
  const days = daysUntil({ key, today });
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  if (days > 1) return `Due in ${days} days`;
  return `${Math.abs(days)} ${Math.abs(days) === 1 ? 'day' : 'days'} overdue`;
};
