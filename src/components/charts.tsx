'use client';

import type { ReactNode } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { cardCls } from '@/components/ui';
import { fmtMoney, num } from '@/lib/format';

const AXIS = { fontSize: 11, fill: '#78716c' } as const;
const GRID = '#e7e5e4';
const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: '1px solid #e7e5e4',
  fontSize: 12,
  boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
} as const;

export const STATUS_COLORS: Record<string, string> = {
  open: '#d97706',
  pending: '#d97706',
  resolved: '#059669',
  approved: '#059669',
  confirmed: '#059669',
  dismissed: '#a8a29e',
  cancelled: '#dc2626',
  suspended: '#dc2626',
  rejected: '#dc2626',
  completed: '#0f766e',
};

export const SERIES_COLORS = ['#0f766e', '#d97706', '#dc2626', '#7c3aed', '#0284c7', '#a8a29e'];

function shortDay(value: string): string {
  const d = new Date(`${value}T00:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function shortMonth(value: string): string {
  const d = new Date(`${value}-01T00:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

export function ChartCard({
  title,
  subtitle,
  action,
  children,
  className = '',
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`${cardCls} p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-stone-900">{title}</h2>
          {subtitle ? <p className="mt-0.5 text-xs text-stone-500">{subtitle}</p> : null}
        </div>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </div>
  );
}

export interface DailyPoint {
  date: string;
  reservations: number;
  bookings: number;
  revenue: string | number;
  new_users: number;
  reports: number;
}

export function ActivityChart({ data }: { data: DailyPoint[] }) {
  const rows = data.map((d) => ({ ...d, label: shortDay(d.date) }));
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={rows} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="gReservations" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f766e" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#0f766e" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="gBookings" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d97706" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#d97706" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tick={AXIS} interval="preserveStartEnd" minTickGap={24} tickLine={false} axisLine={false} />
          <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Area type="monotone" dataKey="reservations" name="Reservations" stroke="#0f766e" strokeWidth={2} fill="url(#gReservations)" />
          <Area type="monotone" dataKey="bookings" name="Ticket bookings" stroke="#d97706" strokeWidth={2} fill="url(#gBookings)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RevenueChart({
  data,
  mode = 'daily',
}: {
  data: DailyPoint[] | Array<{ month: string; revenue: string | number; bookings: number }>;
  mode?: 'daily' | 'monthly';
}) {
  const rows = data.map((d) => ({
    revenue: num(d.revenue),
    bookings: d.bookings,
    label: mode === 'monthly' ? shortMonth((d as { month: string }).month) : shortDay((d as DailyPoint).date),
  }));
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={rows} margin={{ top: 5, right: 8, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id="gRevenue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f766e" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#0f766e" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} minTickGap={16} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(v: number) => `$${v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}k` : v}`} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value) => [fmtMoney(Number(value)), 'Revenue']}
          />
          <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#0f766e" strokeWidth={2} fill="url(#gRevenue)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ReportsTrendChart({ data }: { data: DailyPoint[] }) {
  const rows = data.map((d) => ({ ...d, label: shortDay(d.date) }));
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} minTickGap={24} interval="preserveStartEnd" />
          <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value) => [String(value), 'Reports']} />
          <Bar dataKey="reports" name="Reports" fill="#0f766e" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DonutChart({
  data,
  labelKey = 'status',
  colors = STATUS_COLORS,
  emptyText = 'No data yet.',
}: {
  data: Array<Record<string, string | number>>;
  labelKey?: string;
  colors?: Record<string, string>;
  emptyText?: string;
}) {
  const total = data.reduce((sum, row) => sum + num(row.count), 0);
  if (total === 0) {
    return <p className="py-12 text-center text-sm text-stone-500">{emptyText}</p>;
  }
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="count"
            nameKey={labelKey}
            innerRadius={50}
            outerRadius={78}
            paddingAngle={2}
          >
            {data.map((row, i) => (
              <Cell key={String(row[labelKey])} fill={colors[String(row[labelKey])] || SERIES_COLORS[i % SERIES_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryBarChart({
  data,
  nameKey,
  valueKey = 'count',
  color = '#0f766e',
  emptyText = 'No data yet.',
}: {
  data: Array<Record<string, string | number>>;
  nameKey: string;
  valueKey?: string;
  color?: string;
  emptyText?: string;
}) {
  if (data.length === 0) {
    return <p className="py-12 text-center text-sm text-stone-500">{emptyText}</p>;
  }
  const height = Math.max(180, data.length * 40 + 40);
  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 5, right: 16, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={GRID} horizontal={false} />
          <XAxis type="number" allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey={nameKey} width={100} tick={AXIS} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Bar dataKey={valueKey} fill={color} radius={[0, 4, 4, 0]} barSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
