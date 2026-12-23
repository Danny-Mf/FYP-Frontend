"use client";

import {
  Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { useT } from "./i18n-provider";

// Validated categorical slots (dataviz reference palette, light surface).
const SERIES = ["#257de0", "#f47230", "#00b894"];
const GRID = "#e5e7eb";
const AXIS = "#6b7280";
const TEXT = "#14181f";

function shortDate(iso: string) {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

function TableView({ caption, headers, rows }: { caption: string; headers: string[]; rows: (string | number)[][] }) {
  return (
    <details className="mt-2 text-sm">
      <summary className="cursor-pointer text-slate-600 hover:text-slate-900">{caption}</summary>
      <div className="mt-2 max-h-64 overflow-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="text-xs text-slate-500">{headers.map((h) => <th key={h} className="px-2 py-1 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="border-t border-slate-100">{row.map((cell, j) => <td key={j} className="px-2 py-1 tabular-nums">{cell}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** Daily sales: one series, so no legend; the hover shows the day's figures. */
export function SalesChart({ data }: { data: { day: string; total: number; transactions: number }[] }) {
  const t = useT();
  return (
    <figure>
      <div className="h-64" role="img" aria-label={t("Sales per day for the last 30 days")}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }} barCategoryGap={2}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="day" tickFormatter={shortDate} tick={{ fill: AXIS, fontSize: 11 }} tickLine={false} axisLine={{ stroke: GRID }} minTickGap={16} />
            <YAxis tick={{ fill: AXIS, fontSize: 11 }} tickLine={false} axisLine={false} width={56}
              tickFormatter={(v: number) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))} />
            <Tooltip
              cursor={{ fill: "#f1f5f9" }}
              contentStyle={{ borderRadius: 8, borderColor: GRID, color: TEXT, fontSize: 13 }}
              labelFormatter={(label) => shortDate(String(label))}
              formatter={(value, _name, item) => [`${Number(value).toLocaleString("en-US")} RWF · ${(item.payload as { transactions: number }).transactions} ${t("sales")}`, t("Total")]}
            />
            <Bar dataKey="total" fill={SERIES[0]} radius={[4, 4, 0, 0]} maxBarSize={22} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <TableView
        caption={t("Show as a table")}
        headers={[t("Day"), t("Sales"), t("Total (RWF)")]}
        rows={data.map((d) => [shortDate(d.day), d.transactions, d.total.toLocaleString("en-US")])}
      />
    </figure>
  );
}

type Point = { day: string; actual: number | null; forecast: number | null; backtest: number | null };

/** Actual against forecast sales (FR-66): three named lines, one axis. */
export function ForecastChart({ points }: { points: Point[] }) {
  const t = useT();
  const firstForecast = points.find((p) => p.forecast !== null)?.day;
  const lines = [
    { key: "actual", label: t("Actual sales"), color: SERIES[0], dash: undefined },
    { key: "backtest", label: t("What the model predicted"), color: SERIES[2], dash: "4 3" },
    { key: "forecast", label: t("Forecast"), color: SERIES[1], dash: "6 4" },
  ] as const;
  return (
    <figure>
      <ul className="mb-2 flex flex-wrap gap-4 text-sm text-slate-700" aria-label={t("Legend")}>
        {lines.map((line) => (
          <li key={line.key} className="flex items-center gap-2">
            <svg width="22" height="8" aria-hidden>
              <line x1="0" y1="4" x2="22" y2="4" stroke={line.color} strokeWidth="2" strokeDasharray={line.dash} />
            </svg>
            {line.label}
          </li>
        ))}
      </ul>
      <div className="h-72" role="img" aria-label={t("Actual and forecast units per day")}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="day" tickFormatter={shortDate} tick={{ fill: AXIS, fontSize: 11 }} tickLine={false} axisLine={{ stroke: GRID }} minTickGap={20} />
            <YAxis tick={{ fill: AXIS, fontSize: 11 }} tickLine={false} axisLine={false} width={40} allowDecimals={false} />
            <Tooltip contentStyle={{ borderRadius: 8, borderColor: GRID, color: TEXT, fontSize: 13 }} labelFormatter={(l) => shortDate(String(l))}
              formatter={(value, name) => [value === null ? "-" : Number(value).toFixed(1), lines.find((l) => l.key === name)?.label ?? String(name)]} />
            {firstForecast && <ReferenceLine x={firstForecast} stroke={AXIS} strokeDasharray="2 3" label={{ value: t("Today"), fill: AXIS, fontSize: 11, position: "insideTopLeft" }} />}
            {lines.map((line) => (
              <Line key={line.key} type="linear" dataKey={line.key} stroke={line.color} strokeWidth={2} strokeDasharray={line.dash}
                dot={false} activeDot={{ r: 4, stroke: "#fff", strokeWidth: 2 }} connectNulls={false} isAnimationActive={false} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <TableView
        caption={t("Show as a table")}
        headers={[t("Day"), t("Actual sales"), t("What the model predicted"), t("Forecast")]}
        rows={points.map((p) => [shortDate(p.day), p.actual ?? "-", p.backtest === null ? "-" : p.backtest.toFixed(1), p.forecast === null ? "-" : p.forecast.toFixed(1)])}
      />
    </figure>
  );
}
