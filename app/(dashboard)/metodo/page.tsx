"use client";

import { useMemo } from "react";
import { Topbar } from "@/components/layout/Topbar";
import { Card, KpiCard } from "@/components/ui/Card";
import { countBy, countArrayField, pct } from "@/lib/utils";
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

function bucketHorasSemana(val: number): string {
  if (val <= 20) return "até 20h";
  if (val <= 35) return "21–35h";
  if (val <= 50) return "36–50h";
  if (val <= 70) return "51–70h";
  return "70h+";
}

const HORAS_SEM_ORDER = ["até 20h", "21–35h", "36–50h", "51–70h", "70h+"];

export default function MetodoPage() {
  const withAnki = candidates.filter((c) => c.usa_anki !== undefined);
  const ankiCount = withAnki.filter((c) => c.usa_anki === true).length;

  const withChatgpt = candidates.filter((c) => c.usa_chatgpt !== undefined);
  const chatgptCount = withChatgpt.filter((c) => c.usa_chatgpt === true).length;

  const withMetodo = candidates.filter(
    (c) => c.metodo_questoes != null && c.metodo_questoes !== ""
  );
  const questaoAQuestaoCount = withMetodo.filter((c) =>
    c.metodo_questoes?.toLowerCase().includes("questao_a_questao") ||
    c.metodo_questoes?.toLowerCase().includes("questão a questão")
  ).length;

  const withRedes = candidates.filter((c) => c.deletou_redes_sociais !== undefined);
  const redesCount = withRedes.filter((c) => c.deletou_redes_sociais === true).length;

  const metodoData = useMemo(
    () =>
      countBy(withMetodo, (c) => {
        const m = c.metodo_questoes?.toLowerCase() ?? "";
        if (m.includes("questao_a_questao") || m.includes("questão a questão")) return "Questão a questão";
        if (m.includes("simulado")) return "Simulado";
        if (m.includes("ambos") || m.includes("misto")) return "Ambos";
        return c.metodo_questoes;
      }),
    [withMetodo]
  );

  const ferramentasData = useMemo(() => {
    const anki = candidates.filter((c) => c.usa_anki !== undefined);
    const chatgpt = candidates.filter((c) => c.usa_chatgpt !== undefined);
    const resumo = candidates.filter((c) => c.usa_resumo_proprio !== undefined);
    const redes = candidates.filter((c) => c.deletou_redes_sociais !== undefined);
    return [
      { name: "Anki", value: anki.filter((c) => c.usa_anki).length },
      { name: "ChatGPT", value: chatgpt.filter((c) => c.usa_chatgpt).length },
      { name: "Resumo Próprio", value: resumo.filter((c) => c.usa_resumo_proprio).length },
      { name: "Deletou Redes", value: redes.filter((c) => c.deletou_redes_sociais).length },
    ].filter((d) => d.value > 0);
  }, []);

  const plataformasCursoData = useMemo(
    () => countArrayField(candidates, "plataformas_curso"),
    []
  );

  const plataformasQuestoesData = useMemo(
    () => countArrayField(candidates, "plataformas_questoes"),
    []
  );

  const periodoData = useMemo(
    () =>
      countBy(
        candidates.filter((c) => c.periodo_estudo != null && c.periodo_estudo !== ""),
        (c) => c.periodo_estudo
      ),
    []
  );

  const horasSemana = useMemo(
    () =>
      candidates
        .filter((c) => c.horas_semana != null)
        .map((c) => c.horas_semana as number),
    []
  );

  const horasSemanaData = useMemo(() => {
    const map: Record<string, number> = {};
    for (const v of horasSemana) {
      const b = bucketHorasSemana(v);
      map[b] = (map[b] ?? 0) + 1;
    }
    return HORAS_SEM_ORDER.map((name) => ({ name, value: map[name] ?? 0 }));
  }, [horasSemana]);

  const hasLlmData =
    withAnki.length > 0 ||
    withChatgpt.length > 0 ||
    withMetodo.length > 0 ||
    withRedes.length > 0;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar title="Métodos de Estudo" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <KpiCard
            label="% usa Anki"
            value={withAnki.length > 0 ? pct(ankiCount, withAnki.length) : "—"}
            sub={withAnki.length > 0 ? `${ankiCount} candidatos` : "Dado não disponível"}
          />
          <KpiCard
            label="% usa ChatGPT"
            value={withChatgpt.length > 0 ? pct(chatgptCount, withChatgpt.length) : "—"}
            sub={withChatgpt.length > 0 ? `${chatgptCount} candidatos` : "Dado não disponível"}
          />
          <KpiCard
            label="% questão a questão"
            value={withMetodo.length > 0 ? pct(questaoAQuestaoCount, withMetodo.length) : "—"}
            sub={withMetodo.length > 0 ? `${questaoAQuestaoCount} candidatos` : "Dado não disponível"}
          />
          <KpiCard
            label="% deletou redes"
            value={withRedes.length > 0 ? pct(redesCount, withRedes.length) : "—"}
            sub={withRedes.length > 0 ? `${redesCount} candidatos` : "Dado não disponível"}
          />
        </div>

        {!hasLlmData && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--text-secondary)]">
            Os dados de métodos de estudo ainda não foram extraídos pelo LLM. As análises abaixo estarão disponíveis após a extração.
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Método de Questões */}
          <Card title="Método de Questões">
            {metodoData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={metodoData}
                    cx="50%"
                    cy="45%"
                    outerRadius={100}
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) =>
                      `${name}: ${(percent * 100).toFixed(0)}%`
                    }
                  >
                    {metodoData.map((_, i) => (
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
              <EmptyState message="Dado de método de questões ainda não extraído pelo LLM." />
            )}
          </Card>

          {/* Ferramentas de Estudo */}
          <Card title="Ferramentas de Estudo">
            {ferramentasData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={ferramentasData}
                  layout="vertical"
                  margin={{ top: 4, right: 24, left: 100, bottom: 4 }}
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
                    width={96}
                    tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip {...tooltipProps} />
                  <Bar dataKey="value" name="Candidatos" fill="var(--primary)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState message="Dado de ferramentas ainda não extraído pelo LLM." />
            )}
          </Card>

          {/* Plataformas de Cursos */}
          <Card title="Plataformas de Cursos">
            {plataformasCursoData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={plataformasCursoData}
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
                  <Tooltip {...tooltipProps} />
                  <Bar dataKey="value" name="Candidatos" fill="#22c55e" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState message="Dado de plataformas de cursos ainda não extraído pelo LLM." />
            )}
          </Card>

          {/* Plataformas de Questões */}
          <Card title="Plataformas de Questões">
            {plataformasQuestoesData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={plataformasQuestoesData}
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
                  <Tooltip {...tooltipProps} />
                  <Bar dataKey="value" name="Candidatos" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState message="Dado de plataformas de questões ainda não extraído pelo LLM." />
            )}
          </Card>

          {/* Período Principal de Estudo */}
          <Card title="Período Principal de Estudo">
            {periodoData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={periodoData}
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
                  <Bar dataKey="value" name="Candidatos" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState message="Dado de período de estudo ainda não extraído pelo LLM." />
            )}
          </Card>

          {/* Horas de Estudo por Semana */}
          <Card title="Horas de Estudo por Semana">
            {horasSemana.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={horasSemanaData}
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
                  <Bar dataKey="value" name="Candidatos" fill="#ff6b9d" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState message="Dado de horas semanais ainda não extraído pelo LLM." />
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
