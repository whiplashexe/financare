import type { Frequency, OneTimePlan, RecurringPlan } from '#lib/api/plans.js';

const fromKey = ({ key }: { key: string }) => {
	const [year, month, day] = key.split('-').map(Number);
	return new Date(Date.UTC(year, month - 1, day));
};

export const dayKeyOf = ({ date, timeZone }: { date: Date; timeZone?: string }) =>
	new Intl.DateTimeFormat('en-CA', {
		timeZone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	}).format(date);

const toKey = ({ date }: { date: Date }) => date.toISOString().slice(0, 10);

const daysInMonth = ({ year, month }: { year: number; month: number }) =>
	new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

const nextDue = ({
	current,
	frequency,
	interval,
	anchor
}: {
	current: Date;
	frequency: Frequency;
	interval: number;
	anchor: Date;
}) => {
	if (frequency === 'DAILY') return new Date(current.getTime() + interval * 86400000);
	if (frequency === 'WEEKLY') return new Date(current.getTime() + interval * 7 * 86400000);
	const step = (frequency === 'MONTHLY' ? 1 : 12) * interval;
	const total = current.getUTCFullYear() * 12 + current.getUTCMonth() + step;
	const year = Math.floor(total / 12);
	const month = total % 12;
	const day = Math.min(anchor.getUTCDate(), daysInMonth({ year, month }));
	return new Date(Date.UTC(year, month, day));
};

export const projectRecurring = ({
	plan,
	from,
	to
}: {
	plan: RecurringPlan;
	from: string;
	to: string;
}) => {
	if (plan.status !== 'ACTIVE' || !plan.next_due_date) return [];
	const anchor = fromKey({ key: plan.start_date });
	const limit = plan.end_date && plan.end_date < to ? plan.end_date : to;
	const dates: string[] = [];
	let current = fromKey({ key: plan.next_due_date });
	for (let guard = 0; guard < 400; guard += 1) {
		const key = toKey({ date: current });
		if (key > limit) break;
		if (key >= from) dates.push(key);
		current = nextDue({ current, frequency: plan.frequency, interval: plan.interval, anchor });
	}
	return dates;
};

const monthRange = ({ today, offset }: { today: string; offset: number }) => {
	const [year, month] = today.split('-').map(Number);
	const start = new Date(Date.UTC(year, month - 1 + offset, 1));
	const end = new Date(Date.UTC(year, month + offset, 0));
	return { start: toKey({ date: start }), end: toKey({ date: end }) };
};

export type Prepare = {
	thisMonth: { total: number; count: number };
	nextMonth: { total: number; count: number };
};

const sumOutcome = ({
	recurring,
	oneTime,
	from,
	to
}: {
	recurring: RecurringPlan[];
	oneTime: OneTimePlan[];
	from: string;
	to: string;
}) => {
	let total = 0;
	let count = 0;
	for (const plan of recurring) {
		if (plan.type !== 'OUTCOME') continue;
		const dates = projectRecurring({ plan, from, to });
		total += dates.length * plan.amount;
		count += dates.length;
	}
	for (const plan of oneTime) {
		if (plan.status !== 'PLANNED' && plan.status !== 'MISSED') continue;
		if (plan.date < from || plan.date > to) continue;
		total += plan.target_amount;
		count += 1;
	}
	return { total, count };
};

export const prepareSummary = ({
	recurring,
	oneTime,
	today
}: {
	recurring: RecurringPlan[];
	oneTime: OneTimePlan[];
	today: string;
}): Prepare => {
	const current = monthRange({ today, offset: 0 });
	const next = monthRange({ today, offset: 1 });
	return {
		thisMonth: sumOutcome({ recurring, oneTime, from: '0000-01-01', to: current.end }),
		nextMonth: sumOutcome({ recurring, oneTime, from: next.start, to: next.end })
	};
};

export const dueLabel = ({ key, today }: { key: string; today: string }) => {
	const days = Math.round(
		(fromKey({ key }).getTime() - fromKey({ key: today }).getTime()) / 86400000
	);
	if (days === 0) return 'Due today';
	if (days === 1) return 'Due tomorrow';
	if (days > 1) return `Due in ${days} days`;
	return `${Math.abs(days)} ${Math.abs(days) === 1 ? 'day' : 'days'} overdue`;
};

export type DayPlans = {
	recurring: RecurringPlan[];
	oneTime: OneTimePlan[];
};

export const plansByDay = ({
	recurring,
	oneTime,
	from,
	to
}: {
	recurring: RecurringPlan[];
	oneTime: OneTimePlan[];
	from: string;
	to: string;
}) => {
	const map = new Map<string, DayPlans>();
	const bucket = (key: string) => {
		const existing = map.get(key);
		if (existing) return existing;
		const created: DayPlans = { recurring: [], oneTime: [] };
		map.set(key, created);
		return created;
	};
	for (const plan of recurring) {
		for (const key of projectRecurring({ plan, from, to })) bucket(key).recurring.push(plan);
	}
	for (const plan of oneTime) {
		if (plan.status !== 'PLANNED' && plan.status !== 'MISSED') continue;
		if (plan.date < from || plan.date > to) continue;
		bucket(plan.date).oneTime.push(plan);
	}
	return map;
};

const DAY_MS = 86400000;

export const buildDays = ({
	today,
	past,
	future
}: {
	today: string;
	past: number;
	future: number;
}) => {
	const start = fromKey({ key: today }).getTime() - past * DAY_MS;
	return Array.from({ length: past + future + 1 }, (_, index) => {
		const date = new Date(start + index * DAY_MS);
		return {
			key: date.toISOString().slice(0, 10),
			weekday: new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' }).format(date),
			date: date.getUTCDate(),
			month: new Intl.DateTimeFormat('en-GB', {
				month: 'long',
				year: 'numeric',
				timeZone: 'UTC'
			}).format(date)
		};
	});
};

export const dayTitle = ({ key, today }: { key: string; today: string }) => {
	const days = Math.round(
		(fromKey({ key }).getTime() - fromKey({ key: today }).getTime()) / DAY_MS
	);
	if (days === 0) return 'Today';
	if (days === -1) return 'Yesterday';
	return new Intl.DateTimeFormat('en-GB', {
		weekday: 'long',
		day: 'numeric',
		month: 'short',
		timeZone: 'UTC'
	}).format(fromKey({ key }));
};

const UNITS: Record<Frequency, [string, string]> = {
	DAILY: ['Daily', 'days'],
	WEEKLY: ['Weekly', 'weeks'],
	MONTHLY: ['Monthly', 'months'],
	YEARLY: ['Yearly', 'years']
};

export const repeatLabel = ({ frequency, interval }: { frequency: Frequency; interval: number }) =>
	interval <= 1 ? UNITS[frequency][0] : `Every ${interval} ${UNITS[frequency][1]}`;

export const formatDayKey = (key: string) =>
	new Intl.DateTimeFormat('en-GB', {
		weekday: 'short',
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		timeZone: 'UTC'
	}).format(fromKey({ key }));
