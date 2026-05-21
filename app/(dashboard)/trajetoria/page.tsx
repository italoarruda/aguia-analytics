"use client";

import { useMemo } from "react";
import { Topbar } from "@/components/layout/Topbar";
import { Card, KpiCard } from "@/components/ui/Card";
import { avg, pct } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import type { Candidate } from "@/lib/types";
import candidatesRaw from "@/public/data/candidates.json";

const candidates = candidatesRaw as Candidate[];

const PALETTE = ["#00cfff","#ec4899","#f59e0b","#22c55e","#8b5cf6","#f97316","#06b6d4","#84cc16"];

const tooltipStyle = {
  contentStyle: {
    background: "#0f1929", border: "1px solid #1a2d47",
    borderRadius: 10, color: "#e8f0fe", fontSize: 12,
    boxShadow: "0 4px 20px #00000066",
  },
  labelStyle: { color: "#e8f0fe", fontWeight: 600 },
  itemStyle: { color: "#e8f0fe" },
  cursor: { fill: "rgba(255,255,255,0.03)" },
};

function EmptyState({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-48 gap-2">
      <div className="text-3xl">📊</div>
      <p className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>Aguardando extração LLM</p>
      <p className="text-xs" style={{ color: "var(--text-secondary)", opacity: 0.6 }}>{label}</p>
    </div>
  );
}

function bucketColocacao(v: number) {
  if (v <= 10) return "1–10"; if (v <= 25) return "11–25"; if (v <= 50) return "26–50";
  if (v <= 100) return "51–100"; if (v <= 200) return "101–200"; if (v <= 500) return "201–500"; return "500+";
}
const COL_ORDER = ["1–10","11–25","26–50","51–100","101–200","201–500","500+"];

function bucketTempo(v: number) {
  if (v <= 6) return "0–6m"; if (v <= 12) return "7–12m"; if (v <= 18) return "13–18m";
  if (v <= 24) return "19–24m"; if (v <= 36) return "25–36m"; return "36m+";
}
const TEMPO_ORDER = ["0–6m","7–12m","13–18m","19–24m","25–36m","36m+"];

function bucketHoras(v: number) {
  if (v <= 2) return "1–2h"; if (v <= 4) return "2–4h"; if (v <= 6) return "4–6h";
  if (v <= 8) return "6–8h"; return "8h+";
}
const HORAS_ORDER = ["1–2h","2–4h","4–6h","6–8h","8h+"];

function buildBuckets(vals: number[], fn: (v: number) => string, order: string[]) {
  const m: Record<string, number> = {};
  for (const v of vals) { const b = fn(v); m[b] = (m[b] ?? 0) + 1; }
  return order.map((name) => ({ name, value: m[name] ?? 0 }));
}

export default function TrajetoriaPage() {
  const colocacoes = useMemo(() => candidates.filter((c) => c.colocacao != null).map((c) => c.colocacao as number), []);
  const tentativas = useMemo(() => candidates.filter((c) => c.num_tentativas != null).map((c) => c.num_tentativas as number), []);
  const tempos = useMemo(() => candidates.filter((c) => c.tempo_estudo_meses != null).map((c) => c.tempo_estudo_meses as number), []);
  const horasDia = useMemo(() => candidates.filter((c) => c.horas_dia != null).map((c) => c.horas_dia as number), []);

  const colocacaoBuckets = useMemo(() => buildBuckets(colocacoes, bucketColocacao, COL_ORDER), [colocacoes]);
  const tempoBuckets = useMemo(() => buildBuckets(tempos, bucketTempo, TEMPO_ORDER), [tempos]);
  const horasBuckets = useMemo(() => buildBuckets(horasDia, bucketHoras, HORAS_ORDER), [horasDia]);

  const tentativasData = useMemo(() => {
    const m: Record<string, number> = {};
    for (const v of tentativas) { m[String(v)] = (m[String(v)] ?? 0) + 1; }
    return Object.entries(m).map(([name, value]) => ({ name, value })).sort((a, b) => Number(a.name) - Number(b.name));
  }, [tentativas]);

  const sorted = [...tentativas].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length > 0 ? (sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2) : null;
  const umaVez = tentativas.filter((v) => v === 1).length;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar title="Trajetória até a Aprovação" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KpiCard label="Média Tentativas" value={tentativas.length > 0 ? avg(tentativas).toFixed(1) : "—"} sub={tentativas.length > 0 ? `${tentativas.length} respondentes` : "Aguardando LLM"} index={0} />
          <KpiCard label="Mediana Tentativas" value={median != null ? String(median) : "—"} sub={median != null ? "tentativas" : "Aguardando LLM"} index={1} />
          <KpiCard label="Aprovados 1ª vez" value={tentativas.length > 0 ? pct(umaVez, tentativas.length) : "—"} sub={tentativas.length > 0 ? `${umaVez} candidatos` : "Aguardando LLM"} index={2} />
          <KpiCard label="Maior Colocação" value={colocacoes.length > 0 ? `#${Math.max(...colocacoes)}` : "—"} sub={colocacoes.length > 0 ? `${colocacoes.length} registros` : "Aguardando LLM"} index={3} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Distribuição de Colocações" accent="cyan">
            {colocacoes.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={colocacaoBuckets} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="value" name="Candidatos" radius={[6, 6, 0, 0]}>
                    {colocacaoBuckets.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState label="colocacao" />}
          </Card>

          <Card title="Número de Tentativas" accent="pink">
            {tentativasData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={tentativasData} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="value" name="Candidatos" radius={[6, 6, 0, 0]}>
                    {tentativasData.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState label="num_tentativas" />}
          </Card>

          <Card title="Tempo de Estudo (meses)" accent="amber">
            {tempos.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={tempoBuckets} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="value" name="Candidatos" radius={[6, 6, 0, 0]}>
                    {tempoBuckets.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState label="tempo_estudo_meses" />}
          </Card>

          <Card title="Horas de Estudo por Dia" accent="green">
            {horasDia.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={horasBuckets} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="value" name="Candidatos" radius={[6, 6, 0, 0]}>
                    {horasBuckets.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState label="horas_dia" />}
          </Card>
        </div>
      </div>
    </div>
  );
}
