"use client";

import { useMemo } from "react";
import { Topbar } from "@/components/layout/Topbar";
import { Card, KpiCard } from "@/components/ui/Card";
import { avg, pct } from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { Candidate } from "@/lib/types";
import candidatesRaw from "@/public/data/candidates.json";

const candidates = candidatesRaw as Candidate[];

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center h-48 text-sm text-[var(--text-secondary)]">
      {message}
    </div>
  );
}

const chartTooltipStyle = {
  contentStyle: {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: 8,
    color: "var(--text-primary)",
    fontSize: 12,
  },
  cursor: { fill: "rgba(255,255,255,0.04)" },
};

function bucketColocacao(val: number): string {
  if (val <= 10) return "1–10";
  if (val <= 25) return "11–25";
  if (val <= 50) return "26–50";
  if (val <= 100) return "51–100";
  if (val <= 200) return "101–200";
  if (val <= 500) return "201–500";
  return "500+";
}

const COLOCACAO_ORDER = ["1–10", "11–25", "26–50", "51–100", "101–200", "201–500", "500+"];

function bucketTempo(val: number): string {
  if (val <= 6) return "0–6m";
  if (val <= 12) return "7–12m";
  if (val <= 18) return "13–18m";
  if (val <= 24) return "19–24m";
  if (val <= 36) return "25–36m";
  return "36m+";
}

const TEMPO_ORDER = ["0–6m", "7–12m", "13–18m", "19–24m", "25–36m", "36m+"];

function bucketHoras(val: number): string {
  if (val <= 2) return "1–2h";
  if (val <= 4) return "2–4h";
  if (val <= 6) return "4–6h";
  if (val <= 8) return "6–8h";
  return "8h+";
}

const HORAS_ORDER = ["1–2h", "2–4h", "4–6h", "6–8h", "8h+"];

function buildBuckets(
  items: number[],
  bucketFn: (v: number) => string,
  order: string[]
): { name: string; value: number }[] {
  const map: Record<string, number> = {};
  for (const v of items) {
    const b = bucketFn(v);
    map[b] = (map[b] ?? 0) + 1;
  }
  return order.map((name) => ({ name, value: map[name] ?? 0 }));
}

export default function TrajetoriaPage() {
  const colocacoes = useMemo(
    () => candidates.filter((c) => c.colocacao != null).map((c) => c.colocacao as number),
    []
  );

  const tentativas = useMemo(
    () =>
      candidates
        .filter((c) => c.num_tentativas != null)
        .map((c) => c.num_tentativas as number),
    []
  );

  const tempos = useMemo(
    () =>
      candidates
        .filter((c) => c.tempo_estudo_meses != null)
        .map((c) => c.tempo_estudo_meses as number),
    []
  );

  const horasDia = useMemo(
    () =>
      candidates
        .filter((c) => c.horas_dia != null)
        .map((c) => c.horas_dia as number),
    []
  );

  const colocacaoBuckets = useMemo(
    () => buildBuckets(colocacoes, bucketColocacao, COLOCACAO_ORDER),
    [colocacoes]
  );

  const tempoBuckets = useMemo(
    () => buildBuckets(tempos, bucketTempo, TEMPO_ORDER),
    [tempos]
  );

  const horasBuckets = useMemo(
    () => buildBuckets(horasDia, bucketHoras, HORAS_ORDER),
    [horasDia]
  );

  const tentativasData = useMemo(() => {
    const map: Record<string, number> = {};
    for (const v of tentativas) {
      const key = String(v);
      map[key] = (map[key] ?? 0) + 1;
    }
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => Number(a.name) - Number(b.name));
  }, [tentativas]);

  const avgTentativas = tentativas.length > 0 ? avg(tentativas).toFixed(1) : "—";
  const sorted = [...tentativas].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const medianaTentativas =
    sorted.length > 0
      ? sorted.length % 2 !== 0
        ? String(sorted[mid])
        : String((sorted[mid - 1] + sorted[mid]) / 2)
      : "—";

  const umaVezCount = tentativas.filter((v) => v === 1).length;
  const pctUmaVez =
    tentativas.length > 0 ? pct(umaVezCount, tentativas.length) : "—";

  const maiorColocacao =
    colocacoes.length > 0 ? Math.max(...colocacoes) : null;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar title="Trajetória até a Aprovação" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <KpiCard
            label="Média de Tentativas"
            value={avgTentativas}
            sub={tentativas.length > 0 ? `${tentativas.length} respondentes` : "Dado não disponível"}
          />
          <KpiCard
            label="Mediana de Tentativas"
            value={medianaTentativas}
            sub={tentativas.length > 0 ? "tentativas" : "Dado não disponível"}
          />
          <KpiCard
            label="Aprovados na 1ª vez"
            value={pctUmaVez}
            sub={
              tentativas.length > 0
                ? `${umaVezCount} candidatos`
                : "Dado não disponível"
            }
          />
          <KpiCard
            label="Maior colocação"
            value={maiorColocacao != null ? `#${maiorColocacao}` : "—"}
            sub={colocacoes.length > 0 ? `${colocacoes.length} com colocação` : "Dado não disponível"}
          />
        </div>

        {/* Distribuição de Colocações */}
        <Card title="Distribuição de Colocações (histograma)">
          {colocacoes.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={colocacaoBuckets}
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
                <Tooltip {...chartTooltipStyle} />
                <Bar dataKey="value" name="Candidatos" fill="var(--primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState message="Nenhuma colocação registrada nos dados atuais." />
          )}
        </Card>

        {/* Número de Tentativas */}
        <Card title="Número de Tentativas">
          {tentativasData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={tentativasData}
                margin={{ top: 4, right: 16, left: 0, bottom: 4 }}
              >
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                  axisLine={false}
                  tickLine={false}
                  label={{
                    value: "Tentativas",
                    position: "insideBottom",
                    offset: -4,
                    style: { fill: "var(--text-secondary)", fontSize: 11 },
                  }}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip {...chartTooltipStyle} />
                <Bar dataKey="value" name="Candidatos" fill="var(--primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState message="Dado de número de tentativas ainda não extraído pelo LLM." />
          )}
        </Card>

        {/* Tempo de Estudo */}
        <Card title="Tempo de Estudo (meses)">
          {tempos.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={tempoBuckets}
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
                <Tooltip {...chartTooltipStyle} />
                <Bar dataKey="value" name="Candidatos" fill="var(--primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState message="Dado de tempo de estudo ainda não extraído pelo LLM." />
          )}
        </Card>

        {/* Horas de Estudo por Dia */}
        <Card title="Horas de Estudo por Dia — Distribuição">
          {horasDia.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={horasBuckets}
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
                <Tooltip {...chartTooltipStyle} />
                <Bar dataKey="value" name="Candidatos" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState message="Dado de horas de estudo por dia ainda não extraído pelo LLM." />
          )}
        </Card>
      </div>
    </div>
  );
}
