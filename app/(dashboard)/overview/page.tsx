"use client";

import { useState, useMemo } from "react";
import { Topbar } from "@/components/layout/Topbar";
import { FilterBar } from "@/components/filters/FilterBar";
import { Card, KpiCard } from "@/components/ui/Card";
import { countBy, pct } from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import type { Candidate } from "@/lib/types";
import candidatesRaw from "@/public/data/candidates.json";

const candidates = candidatesRaw as Candidate[];

const allEstados = Array.from(new Set(candidates.map((c) => c.estado))).sort();
const allCargos = Array.from(new Set(candidates.map((c) => c.cargo))).sort();

export default function OverviewPage() {
  const [filters, setFilters] = useState<Record<string, string>>({
    estado: "todos",
    cargo: "todos",
  });

  const filtered = useMemo(() => {
    return candidates.filter((c) => {
      if (filters.estado !== "todos" && c.estado !== filters.estado) return false;
      if (filters.cargo !== "todos" && c.cargo !== filters.cargo) return false;
      return true;
    });
  }, [filters]);

  const total = filtered.length;
  const femCount = filtered.filter((c) => c.sexo === "F").length;
  const top10Count = filtered.filter((c) => c.colocacao != null && c.colocacao <= 10).length;
  const estadoCount = new Set(filtered.map((c) => c.estado)).size;
  const ampCount = filtered.filter((c) => c.modalidade === "ampla").length;

  const cargoCounts = countBy(filtered, (c) => c.cargo);
  const topCargo = cargoCounts[0]?.name ?? "—";

  const orgaoCounts = countBy(filtered, (c) => c.orgao).slice(0, 10);
  const estadoCounts = countBy(filtered, (c) => c.estado);
  const cargosAll = countBy(filtered, (c) => c.cargo);

  const handleFilter = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar title="Overview" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Filters */}
        <FilterBar
          filters={filters}
          options={{
            estado: { label: "Estado", values: allEstados },
            cargo: { label: "Cargo", values: allCargos },
          }}
          onChange={handleFilter}
        />

        {/* KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <KpiCard label="Total Aprovados" value={total} />
          <KpiCard label="% Feminino" value={pct(femCount, total)} sub={`${femCount} mulheres`} />
          <KpiCard
            label="Top 10 Colocação"
            value={pct(top10Count, total)}
            sub={`${top10Count} candidatos`}
          />
          <KpiCard label="Estados" value={estadoCount} sub="representados" />
          <KpiCard label="Cargo + comum" value={topCargo} color="var(--text-primary)" />
          <KpiCard
            label="Ampla concorrência"
            value={pct(ampCount, total)}
            sub={`${ampCount} candidatos`}
          />
        </div>

        {/* Top 10 Órgãos */}
        <Card title="Top 10 Órgãos com mais aprovados">
          <ResponsiveContainer width="100%" height={320}>
            <BarChart
              data={orgaoCounts}
              layout="vertical"
              margin={{ top: 4, right: 24, left: 120, bottom: 4 }}
            >
              <XAxis
                type="number"
                tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={116}
                tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  color: "var(--text-primary)",
                  fontSize: 12,
                }}
                cursor={{ fill: "rgba(255,255,255,0.04)" }}
              />
              <Bar dataKey="value" name="Aprovados" fill="var(--primary)" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Distribuição por Estado */}
        <Card title="Distribuição por Estado">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart
              data={estadoCounts}
              margin={{ top: 4, right: 16, left: 0, bottom: 24 }}
            >
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                axisLine={false}
                tickLine={false}
                angle={-45}
                textAnchor="end"
                interval={0}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  color: "var(--text-primary)",
                  fontSize: 12,
                }}
                cursor={{ fill: "rgba(255,255,255,0.04)" }}
              />
              <Bar dataKey="value" name="Aprovados" fill="var(--primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Distribuição por Cargo */}
        <Card title="Distribuição por Cargo">
          <ResponsiveContainer width="100%" height={360}>
            <BarChart
              data={cargosAll}
              layout="vertical"
              margin={{ top: 4, right: 24, left: 160, bottom: 4 }}
            >
              <XAxis
                type="number"
                tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={156}
                tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  color: "var(--text-primary)",
                  fontSize: 12,
                }}
                cursor={{ fill: "rgba(255,255,255,0.04)" }}
              />
              <Bar dataKey="value" name="Aprovados" fill="var(--primary)" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}
