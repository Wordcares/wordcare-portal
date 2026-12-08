"use client";

import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

// Validated with the dataviz palette checker (colour-blind safe, >= 3:1 on white).
export const SERIES = { study: "#2F6DB5", immigration: "#D9741A", visit: "#8B5CC4" } as const;
const PRIMARY = "#2F6DB5";
const SECONDARY = "#D9741A";
const AXIS = { fontSize: 12, fill: "#64748b" };
const GRID = "#e2e8f0";

type Row = { name: string; count: number };

export function CategoryChart({ data }: { data: { name: string; key: keyof typeof SERIES; count: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 40, top: 8, bottom: 8 }} barCategoryGap={14}>
        <CartesianGrid horizontal={false} stroke={GRID} />
        <XAxis type="number" allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="name" tick={AXIS} width={90} axisLine={false} tickLine={false} />
        <Tooltip cursor={{ fill: "#f1f5f9" }} formatter={(v) => [v, "Applications"]} />
        <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={28}>
          {data.map((d) => <Cell key={d.key} fill={SERIES[d.key]} />)}
          <LabelList dataKey="count" position="right" style={{ fontSize: 12, fill: "#334155", fontWeight: 600 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function HorizontalBars({ data, label }: { data: Row[]; label: string }) {
  const height = Math.max(160, data.length * 34 + 30);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 40, top: 8, bottom: 8 }} barCategoryGap={10}>
        <CartesianGrid horizontal={false} stroke={GRID} />
        <XAxis type="number" allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="name" tick={AXIS} width={120} axisLine={false} tickLine={false} />
        <Tooltip cursor={{ fill: "#f1f5f9" }} formatter={(v) => [v, label]} />
        <Bar dataKey="count" fill={PRIMARY} radius={[0, 4, 4, 0]} maxBarSize={22}>
          <LabelList dataKey="count" position="right" style={{ fontSize: 12, fill: "#334155", fontWeight: 600 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function MonthlyChart({ data }: { data: { month: string; clients: number; applications: number }[] }) {
  const fmt = (m: string) => new Date(`${m}-01T00:00:00`).toLocaleDateString("en-GB", { month: "short", year: "2-digit" });
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ left: 0, right: 16, top: 8, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="month" tickFormatter={fmt} tick={AXIS} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} width={32} />
        <Tooltip labelFormatter={(m) => fmt(String(m))} />
        <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />
        <Line type="monotone" dataKey="clients" name="New clients" stroke={PRIMARY} strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
        <Line type="monotone" dataKey="applications" name="New applications" stroke={SECONDARY} strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}
