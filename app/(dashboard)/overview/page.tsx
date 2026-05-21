"use client";

import { useState, useMemo } from "react";
import { Topbar } from "@/components/layout/Topbar";
import { FilterBar } from "@/components/filters/FilterBar";
import { Card, KpiCard } from "@/components/ui/Card";
import { countBy, pct } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import type { Candidate } from "@/lib/types";
import candidatesRaw from "@/public/data/candidates.json";

const candidates = candidatesRaw as Candidate[];

const allEstados = Array.from(new Set(candidates.map((c) => c.estado))).sort();
const allCargos = Array.from(new Set(candidates.map((c) => c.cargo))).sort();

const PALETTE = ["#00cfff","#ec4899","#f59e0b","#22c55e","#8b5cf6","#f97316","#06b6d4","#84cc16","#a78bfa","#fb923c"];

const tooltipStyle = {
  contentStyle: {
    background: "#0f1929",
    border: "1px solid #1a2d47",
    borderRadius: 10,
    color: "#e8f0fe",
    fontSize: 12,
    boxShadow: "0 4px 20px #00000066",
  },
  labelStyle: { color: "#e8f0fe", fontWeight: 600 },
  itemStyle: { color: "#e8f0fe" },
  cursor: { fill: "rgba(255,255,255,0.03)" },
};

export default function OverviewPage() {
  const [filters, setFilters] = useState<Record<string, string>>({ estado: "todos", cargo: "todos" });

  const filtered = useMemo(() => candidates.filter((c) => {
    if (filters.estado !== "todos" && c.estado !== filters.estado) return false;
    if (filters.cargo !== "todos" && c.cargo !== filters.cargo) return false;
    return true;
  }), [filters]);

  const total = filtered.length;
  const femCount = filtered.filter((c) => c.sexo === "F").length;
  const top10Count = filtered.filter((c) => c.colocacao != null && c.colocacao <= 10).length;
  const estadoCount = new Set(filtered.map((c) => c.estado)).size;
  const ampCount = filtered.filter((c) => c.modalidade === "ampla").length;
  const cotasCount = filtered.filter((c) => c.modalidade !== "ampla").length;

  const cargoCounts = countBy(filtered, (c) => c.cargo);
  const topCargo = cargoCounts[0]?.name ?? "—";
  const orgaoCounts = countBy(filtered, (c) => c.orgao).slice(0, 12);
  const estadoCounts = countBy(filtered, (c) => c.estado);
  const cargosAll = countBy(filtered, (c) => c.cargo);

  const handleFilter = (key: string, value: string) => setFilters((p) => ({ ...p, [key]: value }));

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar title="Overview" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <FilterBar
          filters={filters}
          options={{
            estado: { label: "Estado", values: allEstados },
            cargo: { label: "Cargo", values: allCargos },
          }}
          onChange={handleFilter}
        />

        {/* KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <KpiCard label="Total Aprovados" value={total} index={0} />
          <KpiCard label="Feminino" value={pct(femCount, total)} sub={`${femCount} mulheres`} index={1} />
          <KpiCard label="Top 10" value={pct(top10Count, total)} sub={`${top10Count} candidatos`} index={2} />
          <KpiCard label="Estados" value={estadoCount} sub="representados" index={3} />
          <KpiCard label="Ação Afirmativa" value={pct(cotasCount, total)} sub={`${cotasCount} candidatos`} index={4} />
          <KpiCard label="Cargo + comum" value={topCargo} index={5} />
        </div>

        {/* Top Órgãos + Estados side by side */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Top Órgãos com mais aprovados" accent="cyan">
            <ResponsiveContainer width="100%" height={340}>
              <BarChart data={orgaoCounts} layout="vertical" margin={{ top: 4, right: 24, left: 110, bottom: 4 }}>
                <XAxis type="number" tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={106} tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="value" name="Aprovados" radius={[0, 6, 6, 0]}>
                  {orgaoCounts.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>

          <Card title="Distribuição por Estado" accent="pink">
            <ResponsiveContainer width="100%" height={340}>
              <BarChart data={estadoCounts} margin={{ top: 4, right: 16, left: 0, bottom: 32 }}>
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#6a8aaa" }} axisLine={false} tickLine={false} angle={-45} textAnchor="end" interval={0} />
                <YAxis tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="value" name="Aprovados" radius={[6, 6, 0, 0]}>
                  {estadoCounts.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>

        {/* Cargo */}
        <Card title="Distribuição por Cargo" accent="purple">
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={cargosAll} layout="vertical" margin={{ top: 4, right: 24, left: 170, bottom: 4 }}>
              <XAxis type="number" tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" width={166} tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="value" name="Aprovados" radius={[0, 6, 6, 0]}>
                {cargosAll.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}
