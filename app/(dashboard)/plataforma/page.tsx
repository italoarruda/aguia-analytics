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

const FEATURE_LABELS: Record<string, string> = {
  planejamento: "Planejamento personalizado",
  camicaz: "Camicaz (sprint final)",
  sos: "SOS (reforço urgente)",
  olho_na_vaga: "Olho na Vaga",
  consultor: "Consultor/Orientador",
  bizus: "Bizus do professor",
  tarefas: "Tarefas diárias",
  comparativo: "Comparativo de desempenho",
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

export default function PlataformaPage() {
  const withRecomendou = candidates.filter((c) => c.recomendou_plataforma !== undefined);
  const recomendouCount = withRecomendou.filter((c) => c.recomendou_plataforma === true).length;

  const withCamicaz = candidates.filter((c) => c.usa_camicaz !== undefined);
  const camicazCount = withCamicaz.filter((c) => c.usa_camicaz === true).length;

  const featuresRaw = useMemo(() => countArrayField(candidates, "features_plataforma"), []);
  const totalFeaturesCitadas = featuresRaw.reduce((acc, d) => acc + d.value, 0);

  const withSentimento = candidates.filter(
    (c) => c.sentimento_geral != null && c.sentimento_geral !== ""
  );
  const positivoCount = withSentimento.filter((c) =>
    c.sentimento_geral?.toLowerCase().includes("positiv")
  ).length;

  const featuresData = useMemo(
    () =>
      featuresRaw.map((d) => ({
        name: FEATURE_LABELS[d.name] ?? d.name,
        value: d.value,
      })),
    [featuresRaw]
  );

  const recomendouData = useMemo(() => {
    const simCount = withRecomendou.filter((c) => c.recomendou_plataforma === true).length;
    const naoCount = withRecomendou.filter((c) => c.recomendou_plataforma === false).length;
    const naoMencionadoCount = candidates.length - withRecomendou.length;
    return [
      { name: "Sim", value: simCount },
      { name: "Não", value: naoCount },
      { name: "Não mencionado", value: naoMencionadoCount },
    ].filter((d) => d.value > 0);
  }, [withRecomendou]);

  const sentimentoData = useMemo(
    () =>
      countBy(withSentimento, (c) => {
        const s = c.sentimento_geral?.toLowerCase() ?? "";
        if (s.includes("positiv")) return "Positivo";
        if (s.includes("neutro")) return "Neutro";
        if (s.includes("misto")) return "Misto";
        return c.sentimento_geral;
      }),
    [withSentimento]
  );

  const hasLlmData =
    withRecomendou.length > 0 ||
    withCamicaz.length > 0 ||
    featuresRaw.length > 0 ||
    withSentimento.length > 0;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar title="Analytics da Plataforma" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <KpiCard
            label="% recomendou"
            value={
              withRecomendou.length > 0
                ? pct(recomendouCount, withRecomendou.length)
                : "—"
            }
            sub={
              withRecomendou.length > 0
                ? `${recomendouCount} candidatos`
                : "Dado não disponível"
            }
          />
          <KpiCard
            label="% usou Camicaz"
            value={
              withCamicaz.length > 0
                ? pct(camicazCount, withCamicaz.length)
                : "—"
            }
            sub={
              withCamicaz.length > 0
                ? `${camicazCount} candidatos`
                : "Dado não disponível"
            }
          />
          <KpiCard
            label="Features citadas"
            value={totalFeaturesCitadas > 0 ? totalFeaturesCitadas : "—"}
            sub={
              featuresRaw.length > 0
                ? `${featuresRaw.length} features distintas`
                : "Dado não disponível"
            }
          />
          <KpiCard
            label="% sentimento positivo"
            value={
              withSentimento.length > 0
                ? pct(positivoCount, withSentimento.length)
                : "—"
            }
            sub={
              withSentimento.length > 0
                ? `${positivoCount} candidatos`
                : "Dado não disponível"
            }
            color="#22c55e"
          />
        </div>

        {!hasLlmData && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--text-secondary)]">
            Os dados de uso da plataforma ainda não foram extraídos pelo LLM. As análises abaixo estarão disponíveis após a extração.
          </div>
        )}

        {/* Features da plataforma */}
        <Card title="Features da plataforma mais citadas">
          {featuresData.length > 0 ? (
            <ResponsiveContainer width="100%" height={360}>
              <BarChart
                data={featuresData}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 220, bottom: 4 }}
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
                  width={216}
                  tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip {...tooltipProps} />
                <Bar
                  dataKey="value"
                  name="Citações"
                  fill="var(--primary)"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState message="Dado de features da plataforma ainda não extraído pelo LLM." />
          )}
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recomendaria a plataforma? */}
          <Card title="Recomendaria a plataforma?">
            {recomendouData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={recomendouData}
                    cx="50%"
                    cy="45%"
                    outerRadius={100}
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) =>
                      `${name}: ${(percent * 100).toFixed(0)}%`
                    }
                  >
                    {recomendouData.map((_, i) => (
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
              <EmptyState message="Dado de recomendação ainda não extraído pelo LLM." />
            )}
          </Card>

          {/* Sentimento Geral */}
          <Card title="Sentimento Geral da Entrevista">
            {sentimentoData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={sentimentoData}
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
                    fill="#22c55e"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState message="Dado de sentimento geral ainda não extraído pelo LLM." />
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
