"use client";

import { useMemo } from "react";
import { Topbar } from "@/components/layout/Topbar";
import { Card, KpiCard } from "@/components/ui/Card";
import { countBy, pct } from "@/lib/utils";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
} from "recharts";
import type { Candidate } from "@/lib/types";
import candidatesRaw from "@/public/data/candidates.json";

const candidates = candidatesRaw as Candidate[];

const COLORS = ["#00cfff", "#ff6b9d", "#f59e0b", "#22c55e", "#8b5cf6"];

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center h-48 text-sm text-[var(--text-secondary)]">
      {message}
    </div>
  );
}

const CustomTooltip = ({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { name: string; value: number }[];
}) => {
  if (active && payload && payload.length) {
    return (
      <div
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: 8,
          padding: "8px 12px",
          color: "var(--text-primary)",
          fontSize: 12,
        }}
      >
        <p>{payload[0].name}</p>
        <p style={{ color: "var(--primary)", fontWeight: 600 }}>{payload[0].value}</p>
      </div>
    );
  }
  return null;
};

export default function PerfilPage() {
  const total = candidates.length;

  const femCount = candidates.filter((c) => c.sexo === "F").length;

  const withFilhosData = candidates.filter((c) => c.tem_filhos !== undefined);
  const filhosCount = withFilhosData.filter((c) => c.tem_filhos === true).length;

  const withEstadoCivil = candidates.filter(
    (c) => c.estado_civil != null && c.estado_civil !== ""
  );
  const casadosCount = withEstadoCivil.filter(
    (c) => c.estado_civil?.toLowerCase().includes("casad")
  ).length;

  const sexoData = countBy(candidates, (c) => (c.sexo === "F" ? "Feminino" : "Masculino"));

  const profissaoData = useMemo(() => {
    return countBy(
      candidates.filter((c) => c.profissao_anterior != null && c.profissao_anterior !== ""),
      (c) => c.profissao_anterior
    ).slice(0, 10);
  }, []);

  const estadoCivilData = useMemo(() => {
    return countBy(
      candidates.filter((c) => c.estado_civil != null && c.estado_civil !== ""),
      (c) => c.estado_civil
    );
  }, []);

  const modalidadeData = countBy(candidates, (c) => {
    const map: Record<string, string> = {
      ampla: "Ampla Concorrência",
      cotas: "Cotas",
      negro: "Negro",
      pcd: "PCD",
    };
    return map[c.modalidade] ?? c.modalidade;
  });

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar title="Perfil dos Aprovados" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <KpiCard label="Total Aprovados" value={total} />
          <KpiCard
            label="% Feminino"
            value={pct(femCount, total)}
            sub={`${femCount} mulheres`}
          />
          <KpiCard
            label="% com Filhos"
            value={
              withFilhosData.length > 0
                ? pct(filhosCount, withFilhosData.length)
                : "—"
            }
            sub={withFilhosData.length > 0 ? `${filhosCount} respondentes` : "Dado não disponível"}
          />
          <KpiCard
            label="% Casados"
            value={
              withEstadoCivil.length > 0
                ? pct(casadosCount, withEstadoCivil.length)
                : "—"
            }
            sub={withEstadoCivil.length > 0 ? `${casadosCount} respondentes` : "Dado não disponível"}
          />
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Distribuição por Sexo */}
          <Card title="Distribuição por Sexo">
            <ResponsiveContainer width="100%" height={350}>
              <PieChart>
                <Pie
                  data={sexoData}
                  cx="50%"
                  cy="45%"
                  outerRadius={120}
                  dataKey="value"
                  nameKey="name"
                  label={({ name, percent }) =>
                    `${name}: ${(percent * 100).toFixed(0)}%`
                  }
                  labelLine={true}
                >
                  {sexoData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  formatter={(value) => (
                    <span style={{ color: "var(--text-secondary)", fontSize: 12 }}>{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </Card>

          {/* Profissão Anterior */}
          <Card title="Profissão Anterior">
            {profissaoData.length > 0 ? (
              <ResponsiveContainer width="100%" height={350}>
                <BarChart
                  data={profissaoData}
                  layout="vertical"
                  margin={{ top: 4, right: 24, left: 140, bottom: 4 }}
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
                    width={136}
                    tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="value" name="Candidatos" fill="var(--primary)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState message="Dado de profissão anterior ainda não extraído pelo LLM." />
            )}
          </Card>

          {/* Estado Civil */}
          <Card title="Estado Civil">
            {estadoCivilData.length > 0 ? (
              <ResponsiveContainer width="100%" height={350}>
                <PieChart>
                  <Pie
                    data={estadoCivilData}
                    cx="50%"
                    cy="45%"
                    outerRadius={120}
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) =>
                      `${name}: ${(percent * 100).toFixed(0)}%`
                    }
                  >
                    {estadoCivilData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    formatter={(value) => (
                      <span style={{ color: "var(--text-secondary)", fontSize: 12 }}>{value}</span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState message="Dado de estado civil ainda não extraído pelo LLM." />
            )}
          </Card>

          {/* Modalidade de Concorrência */}
          <Card title="Modalidade de Concorrência">
            <ResponsiveContainer width="100%" height={350}>
              <PieChart>
                <Pie
                  data={modalidadeData}
                  cx="50%"
                  cy="45%"
                  outerRadius={120}
                  dataKey="value"
                  nameKey="name"
                  label={({ name, percent }) =>
                    `${name}: ${(percent * 100).toFixed(0)}%`
                  }
                >
                  {modalidadeData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  formatter={(value) => (
                    <span style={{ color: "var(--text-secondary)", fontSize: 12 }}>{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </div>
      </div>
    </div>
  );
}
