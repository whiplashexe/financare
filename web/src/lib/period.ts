import type { Range } from '#lib/api/reports.js';

const fromKey = ({ key }: { key: string }) => new Date(`${key}T00:00:00Z`);

export type PeriodKind = 'this' | 'last' | 'three' | 'custom';

const DAY_MS = 24 * 60 * 60 * 1000;

const toKey = ({ time }: { time: number }) => new Date(time).toISOString().slice(0, 10);

const monthStart = ({ key, offset }: { key: string; offset: number }) => {
	const date = fromKey({ key });
	return toKey({ time: Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1) });
};

export const rangeOf = ({
	kind,
	today,
	custom
}: {
	kind: PeriodKind;
	today: string;
	custom: Range;
}): Range => {
	if (kind === 'this') return { from: monthStart({ key: today, offset: 0 }), to: today };
	if (kind === 'last') {
		const start = monthStart({ key: today, offset: -1 });
		const end = fromKey({ key: monthStart({ key: today, offset: 0 }) }).getTime() - DAY_MS;
		return { from: start, to: toKey({ time: end }) };
	}
	if (kind === 'three') return { from: monthStart({ key: today, offset: -2 }), to: today };
	return custom;
};

export const previousRange = ({ range }: { range: Range }): Range => {
	const from = fromKey({ key: range.from }).getTime();
	const to = fromKey({ key: range.to }).getTime();
	const length = Math.round((to - from) / DAY_MS) + 1;
	return {
		from: toKey({ time: from - length * DAY_MS }),
		to: toKey({ time: from - DAY_MS })
	};
};

export const percentChange = ({ current, previous }: { current: number; previous: number }) =>
	previous === 0 ? null : Math.round(((current - previous) / previous) * 100);

export const formatCompact = ({ amount }: { amount: number }) => {
	const abs = Math.abs(amount);
	const trim = (value: number) => String(Math.round(value * 10) / 10).replace('.', ',');
	if (abs >= 1_000_000_000) return `${trim(amount / 1_000_000_000)} M`;
	if (abs >= 1_000_000) return `${trim(amount / 1_000_000)} jt`;
	if (abs >= 1_000) return `${trim(amount / 1_000)} rb`;
	return String(amount);
};
