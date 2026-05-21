"use client";

import { useMemo } from "react";
import { Topbar } from "@/components/layout/Topbar";
import { Card, KpiCard } from "@/components/ui/Card";
import { countArrayField, countBy, pct } from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import type { Candidate } from "@/lib/types";
import candidatesRaw from "@/public/data/candidates.json";

const candidates = candidatesRaw as Candidate[];
const COLORS = ["#00cfff", "#ff6b9d", "#f59e0b", "#22c55e", "#8b5cf6"];

const DESAFIO_LABELS: Record<string, string> = {
  filhos: "Filhos pequenos",
  trabalho: "Trabalho simultâneo",
  mudanca_cidade: "Mudança de cidade",
  saude_mental: "Saúde mental",
  financeiro: "Questão financeira",
  rotina_militar: "Rotina militar",
  gestacao: "Gravidez durante estudos",
  falta_tempo: "Falta de tempo",
  outros: "Outros",
};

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

const tooltipProps = {
  contentStyle: {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: 8,
    color: "var(--text-primary)",
    fontSize: 12,
  },
  cursor: { fill: "rgba(255,255,255,0.04)" },
};

export default function DesafiosPage() {
  const withFilhos = candidates.filter((c) => c.tem_filhos !== undefined);
  const filhosCount = withFilhos.filter((c) => c.tem_filhos === true).length;

  const withDesistencia = candidates.filter((c) => c.mencionou_desistencia !== undefined);
  const desistenciaCount = withDesistencia.filter(
    (c) => c.mencionou_desistencia === true
  ).length;

  const withDesafios = candidates.filter(
    (c) => c.desafios != null && c.desafios.length > 0
  );
  const rotinaMilitarCount = withDesafios.filter((c) =>
    c.desafios?.includes("rotina_militar")
  ).length;
  const mudancaCidadeCount = withDesafios.filter((c) =>
    c.desafios?.includes("mudanca_cidade")
  ).length;

  const desafiosRaw = useMemo(() => countArrayField(candidates, "desafios"), []);
  const desafiosData = useMemo(
    () =>
      desafiosRaw.map((d) => ({
        name: DESAFIO_LABELS[d.name] ?? d.name,
        value: d.value,
      })),
    [desafiosRaw]
  );

  const desistenciaData = useMemo(() => {
    if (withDesistencia.length === 0) return [];
    const simCount = withDesistencia.filter((c) => c.mencionou_desistencia === true).length;
    const naoCount = withDesistencia.filter((c) => c.mencionou_desistencia === false).length;
    return [
      { name: "Sim", value: simCount },
      { name: "Não", value: naoCount },
    ].filter((d) => d.value > 0);
  }, [withDesistencia]);

  const situacaoFamiliarData = useMemo(() => {
    const comFilhos = candidates.filter((c) => c.tem_filhos !== undefined);
    const semFilhos = candidates.filter((c) => c.tem_filhos !== undefined);
    return [
      { name: "Com filhos", value: comFilhos.filter((c) => c.tem_filhos === true).length },
      { name: "Sem filhos", value: semFilhos.filter((c) => c.tem_filhos === false).length },
    ].filter((d) => d.value > 0);
  }, []);

  const estadoCivilData = useMemo(
    () =>
      countBy(
        candidates.filter((c) => c.estado_civil != null && c.estado_civil !== ""),
        (c) => c.estado_civil
      ),
    []
  );

  const hasLlmData =
    withFilhos.length > 0 ||
    withDesistencia.length > 0 ||
    withDesafios.length > 0;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar title="Desafios e Obstáculos" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <KpiCard
            label="% com Filhos"
            value={withFilhos.length > 0 ? pct(filhosCount, withFilhos.length) : "—"}
            sub={withFilhos.length > 0 ? `${filhosCount} candidatos` : "Dado não disponível"}
          />
          <KpiCard
            label="% mencionou desistir"
            value={
              withDesistencia.length > 0
                ? pct(desistenciaCount, withDesistencia.length)
                : "—"
            }
            sub={
              withDesistencia.length > 0
                ? `${desistenciaCount} candidatos`
                : "Dado não disponível"
            }
            color="#ff6b9d"
          />
          <KpiCard
            label="Rotina militar"
            value={
              withDesafios.length > 0
                ? pct(rotinaMilitarCount, withDesafios.length)
                : "—"
            }
            sub={
              withDesafios.length > 0
                ? `${rotinaMilitarCount} candidatos`
                : "Dado não disponível"
            }
          />
          <KpiCard
            label="Mudança de cidade"
            value={
              withDesafios.length > 0
                ? pct(mudancaCidadeCount, withDesafios.length)
                : "—"
            }
            sub={
              withDesafios.length > 0
                ? `${mudancaCidadeCount} candidatos`
                : "Dado não disponível"
            }
          />
        </div>

        {!hasLlmData && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--text-secondary)]">
            Os dados de desafios ainda não foram extraídos pelo LLM. As análises abaixo estarão disponíveis após a extração.
          </div>
        )}

        {/* Principais Desafios */}
        <Card title="Principais Desafios">
          {desafiosData.length > 0 ? (
            <ResponsiveContainer width="100%" height={360}>
              <BarChart
                data={desafiosData}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 180, bottom: 4 }}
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
                  width={176}
                  tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip {...tooltipProps} />
                <Bar
                  dataKey="value"
                  name="Candidatos"
                  fill="#ff6b9d"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState message="Dado de desafios ainda não extraído pelo LLM." />
          )}
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Mencionou querer desistir */}
          <Card title="Mencionou querer desistir">
            {desistenciaData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={desistenciaData}
                    cx="50%"
                    cy="45%"
                    outerRadius={100}
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) =>
                      `${name}: ${(percent * 100).toFixed(0)}%`
                    }
                  >
                    {desistenciaData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    formatter={(value) => (
                      <span style={{ color: "var(--text-secondary)", fontSize: 12 }}>
                        {value}
                      </span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState message="Dado de menção à desistência ainda não extraído pelo LLM." />
            )}
          </Card>

          {/* Situação Familiar */}
          <Card title="Situação Familiar">
            {situacaoFamiliarData.length > 0 || estadoCivilData.length > 0 ? (
              <div className="space-y-4">
                {situacaoFamiliarData.length > 0 && (
                  <>
                    <p className="text-xs text-[var(--text-secondary)] font-medium uppercase tracking-wide">
                      Filhos
                    </p>
                    <ResponsiveContainer width="100%" height={100}>
                      <BarChart
                        data={situacaoFamiliarData}
                        margin={{ top: 4, right: 16, left: 0, bottom: 4 }}
                      >
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip {...tooltipProps} />
                        <Bar
                          dataKey="value"
                          name="Candidatos"
                          fill="var(--primary)"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </>
                )}
                {estadoCivilData.length > 0 && (
                  <>
                    <p className="text-xs text-[var(--text-secondary)] font-medium uppercase tracking-wide">
                      Estado Civil
                    </p>
                    <ResponsiveContainer width="100%" height={120}>
                      <BarChart
                        data={estadoCivilData}
                        margin={{ top: 4, right: 16, left: 0, bottom: 4 }}
                      >
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip {...tooltipProps} />
                        <Bar
                          dataKey="value"
                          name="Candidatos"
                          fill="#f59e0b"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </>
                )}
              </div>
            ) : (
              <EmptyState message="Dados de situação familiar ainda não extraídos pelo LLM." />
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
