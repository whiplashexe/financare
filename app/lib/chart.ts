import type { CategoryOutcome } from '@/lib/api/reports';
import { THEME } from '@/lib/theme';

export const CATEGORY_COLORS = [
  THEME.light.chart1,
  THEME.light.chart2,
  THEME.light.chart3,
  THEME.light.chart4,
  THEME.light.chart5,
  'hsl(262 52% 55%)',
  'hsl(340 65% 55%)',
  'hsl(95 40% 45%)',
];

export const OTHERS_COLOR = 'hsl(0 0% 60%)';
export const MAX_SLICES = 6;

export type Slice = { key: string; name: string; total: number; percent: number; color: string };

export const toSlices = ({ items }: { items: CategoryOutcome[] }): Slice[] => {
  const head = items.slice(0, MAX_SLICES);
  const rest = items.slice(MAX_SLICES);
  const slices = head.map((item, index) => ({
    key: item.category_id ?? 'uncategorized',
    name: item.name,
    total: item.total,
    percent: item.percent,
    color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
  }));
  if (rest.length === 0) return slices;
  return [
    ...slices,
    {
      key: 'others',
      name: 'Others',
      total: rest.reduce((sum, item) => sum + item.total, 0),
      percent: Math.round(rest.reduce((sum, item) => sum + item.percent, 0) * 10) / 10,
      color: OTHERS_COLOR,
    },
  ];
};
