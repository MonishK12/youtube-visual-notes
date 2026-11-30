"use client";

import React, { useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { BarChart3, TrendingUp, PieChart as PieIcon, Activity } from "lucide-react";
import type { ChartSpec } from "@/lib/types";

const PALETTE = ["#6366f1", "#22d3ee", "#10b981", "#f59e0b", "#ec4899", "#a78bfa"];

export function DataChart({ chart }: { chart: ChartSpec }) {
  const [activeType, setActiveType] = useState<ChartSpec["chartType"]>(chart.chartType);

  if (!chart.data || chart.data.length === 0 || !chart.series || chart.series.length === 0) {
    return null;
  }

  const firstSeries = chart.series[0];

  return (
    <div className="print-card rounded-xl border border-cyan-500/25 bg-[#0f141e] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-900/60 px-4 py-2.5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-md bg-cyan-500/15 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider text-cyan-300 border border-cyan-500/30">
              Data Graph
            </span>
            <h4 className="text-sm font-semibold text-slate-100">{chart.title}</h4>
            {chart.isEstimated && (
              <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400 border border-slate-700">
                Illustrative scale from explanation
              </span>
            )}
          </div>
          {chart.subtitle && <p className="mt-0.5 text-xs text-slate-400">{chart.subtitle}</p>}
        </div>

        <div className="no-print flex items-center gap-1 rounded-lg bg-slate-950/70 p-1 border border-slate-800">
          {(
            [
              { id: "bar", icon: BarChart3, label: "Bar" },
              { id: "line", icon: TrendingUp, label: "Line" },
              { id: "area", icon: Activity, label: "Area" },
              { id: "pie", icon: PieIcon, label: "Pie" },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const selected = activeType === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveType(item.id)}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition ${
                  selected
                    ? "bg-cyan-500/20 text-cyan-200 border border-cyan-500/40"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Icon className="h-3 w-3" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-4">
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {activeType === "bar" ? (
              <BarChart data={chart.data} margin={{ top: 10, right: 16, left: 4, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey={chart.xKey}
                  stroke="#94a3b8"
                  tick={{ fill: "#94a3b8", fontSize: 12 }}
                  label={
                    chart.xAxisLabel
                      ? { value: chart.xAxisLabel, position: "insideBottom", offset: -10, fill: "#94a3b8", fontSize: 11 }
                      : undefined
                  }
                />
                <YAxis
                  stroke="#94a3b8"
                  tick={{ fill: "#94a3b8", fontSize: 12 }}
                  label={
                    chart.yAxisLabel
                      ? { value: chart.yAxisLabel, angle: -90, position: "insideLeft", fill: "#94a3b8", fontSize: 11 }
                      : undefined
                  }
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0b1120",
                    borderColor: "#334155",
                    borderRadius: "8px",
                    color: "#f8fafc",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                {chart.series.map((s, idx) => (
                  <Bar
                    key={s.key}
                    dataKey={s.key}
                    name={s.label}
                    fill={s.color || PALETTE[idx % PALETTE.length]}
                    radius={[6, 6, 0, 0]}
                  />
                ))}
              </BarChart>
            ) : activeType === "line" ? (
              <LineChart data={chart.data} margin={{ top: 10, right: 16, left: 4, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey={chart.xKey} stroke="#94a3b8" tick={{ fill: "#94a3b8", fontSize: 12 }} />
                <YAxis stroke="#94a3b8" tick={{ fill: "#94a3b8", fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0b1120",
                    borderColor: "#334155",
                    borderRadius: "8px",
                    color: "#f8fafc",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                {chart.series.map((s, idx) => (
                  <Line
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.label}
                    stroke={s.color || PALETTE[idx % PALETTE.length]}
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                ))}
              </LineChart>
            ) : activeType === "area" ? (
              <AreaChart data={chart.data} margin={{ top: 10, right: 16, left: 4, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey={chart.xKey} stroke="#94a3b8" tick={{ fill: "#94a3b8", fontSize: 12 }} />
                <YAxis stroke="#94a3b8" tick={{ fill: "#94a3b8", fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0b1120",
                    borderColor: "#334155",
                    borderRadius: "8px",
                    color: "#f8fafc",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                {chart.series.map((s, idx) => {
                  const color = s.color || PALETTE[idx % PALETTE.length];
                  return (
                    <Area
                      key={s.key}
                      type="monotone"
                      dataKey={s.key}
                      name={s.label}
                      stroke={color}
                      fill={color}
                      fillOpacity={0.2}
                      strokeWidth={2}
                    />
                  );
                })}
              </AreaChart>
            ) : (
              <PieChart>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0b1120",
                    borderColor: "#334155",
                    borderRadius: "8px",
                    color: "#f8fafc",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Pie
                  data={chart.data}
                  dataKey={firstSeries.key}
                  nameKey={chart.xKey}
                  cx="50%"
                  cy="50%"
                  outerRadius={95}
                  label
                >
                  {chart.data.map((_, idx) => (
                    <Cell key={idx} fill={PALETTE[idx % PALETTE.length]} />
                  ))}
                </Pie>
              </PieChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
