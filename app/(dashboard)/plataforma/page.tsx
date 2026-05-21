"use client";

import { useMemo } from "react";
import { Topbar } from "@/components/layout/Topbar";
import { Card, KpiCard } from "@/components/ui/Card";
import { countArrayField, countBy, pct } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import type { Candidate } from "@/lib/types";
import candidatesRaw from "@/public/data/candidates.json";

const candidates = candidatesRaw as Candidate[];

const PALETTE = ["#00cfff","#22c55e","#ec4899","#f59e0b","#8b5cf6","#f97316","#06b6d4","#84cc16"];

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

function EmptyState({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-48 gap-2">
      <div className="text-3xl">📊</div>
      <p className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>Aguardando extração LLM</p>
      <p className="text-xs" style={{ color: "var(--text-secondary)", opacity: 0.6 }}>{label}</p>
    </div>
  );
}

function CustomLabel({ cx, cy, midAngle, outerRadius, percent, name }: { cx: number; cy: number; midAngle: number; outerRadius: number; percent: number; name: string }) {
  if (percent < 0.05) return null;
  const R = Math.PI / 180, r = outerRadius + 28;
  const x = cx + r * Math.cos(-midAngle * R), y = cy + r * Math.sin(-midAngle * R);
  return <text x={x} y={y} fill="#e8f0fe" textAnchor={x > cx ? "start" : "end"} dominantBaseline="central" fontSize={11} fontWeight={600}>{`${name} ${(percent * 100).toFixed(0)}%`}</text>;
}

export default function PlataformaPage() {
  const withRecomendou  = candidates.filter((c) => c.recomendou_plataforma !== undefined);
  const withCamicaz     = candidates.filter((c) => c.usa_camicaz !== undefined);
  const withSentimento  = candidates.filter((c) => c.sentimento_geral);
  const featuresRaw     = useMemo(() => countArrayField(candidates, "features_plataforma"), []);

  const recomendouCount = withRecomendou.filter((c) => c.recomendou_plataforma).length;
  const camicazCount    = withCamicaz.filter((c) => c.usa_camicaz).length;
  const totalFeatures   = featuresRaw.reduce((s, d) => s + d.value, 0);
  const positivoCount   = withSentimento.filter((c) => c.sentimento_geral?.includes("positiv")).length;

  const featuresData = useMemo(() =>
    featuresRaw.map((d) => ({ name: FEATURE_LABELS[d.name] ?? d.name, value: d.value }))
  , [featuresRaw]);

  const recomendouData = useMemo(() => [
    { name: "Sim", value: withRecomendou.filter((c) => c.recomendou_plataforma).length },
    { name: "Não", value: withRecomendou.filter((c) => !c.recomendou_plataforma).length },
    { name: "Não mencionado", value: candidates.length - withRecomendou.length },
  ].filter((d) => d.value > 0), [withRecomendou]);

  const sentimentoData = useMemo(() =>
    countBy(withSentimento, (c) => {
      const s = c.sentimento_geral?.toLowerCase() ?? "";
      if (s.includes("positiv")) return "Positivo";
      if (s.includes("neutro")) return "Neutro";
      if (s.includes("misto")) return "Misto";
      return c.sentimento_geral ?? "Outro";
    })
  , [withSentimento]);

  const SENT_COLORS: Record<string, string> = { Positivo: "#22c55e", Neutro: "#f59e0b", Misto: "#00cfff" };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar title="Analytics da Plataforma" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KpiCard label="% Recomendou" value={withRecomendou.length > 0 ? pct(recomendouCount, withRecomendou.length) : "—"} sub={withRecomendou.length > 0 ? `${recomendouCount} candidatos` : "Aguardando LLM"} index={0} />
          <KpiCard label="% usou Camicaz" value={withCamicaz.length > 0 ? pct(camicazCount, withCamicaz.length) : "—"} sub={withCamicaz.length > 0 ? `${camicazCount} candidatos` : "Aguardando LLM"} index={3} />
          <KpiCard label="Menções a Features" value={totalFeatures > 0 ? totalFeatures : "—"} sub={featuresRaw.length > 0 ? `${featuresRaw.length} features distintas` : "Aguardando LLM"} index={4} />
          <KpiCard label="% Sentimento Positivo" value={withSentimento.length > 0 ? pct(positivoCount, withSentimento.length) : "—"} sub={withSentimento.length > 0 ? `${positivoCount} candidatos` : "Aguardando LLM"} index={3} />
        </div>

        <Card title="Features da Plataforma mais citadas" accent="cyan">
          {featuresData.length > 0 ? (
            <ResponsiveContainer width="100%" height={380}>
              <BarChart data={featuresData} layout="vertical" margin={{ top: 4, right: 24, left: 225, bottom: 4 }}>
                <XAxis type="number" tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={221} tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="value" name="Citações" radius={[0, 6, 6, 0]}>
                  {featuresData.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyState label="features_plataforma" />}
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Recomendaria a plataforma?" accent="green">
            {recomendouData.length > 0 ? (
              <ResponsiveContainer width="100%" height={320}>
                <PieChart>
                  <Pie data={recomendouData} cx="50%" cy="45%" outerRadius={120} innerRadius={50}
                    dataKey="value" nameKey="name" labelLine={false}
                    label={(props) => <CustomLabel {...props} />}
                  >
                    {recomendouData.map((_, i) => <Cell key={i} fill={PALETTE[i]} strokeWidth={0} />)}
                  </Pie>
                  <Tooltip {...tooltipStyle} />
                  <Legend formatter={(v) => <span style={{ color: "#6a8aaa", fontSize: 12 }}>{v}</span>} />
                </PieChart>
              </ResponsiveContainer>
            ) : <EmptyState label="recomendou_plataforma" />}
          </Card>

          <Card title="Sentimento Geral da Entrevista" accent="amber">
            {sentimentoData.length > 0 ? (
              <ResponsiveContainer width="100%" height={320}>
                <BarChart data={sentimentoData} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="value" name="Candidatos" radius={[6, 6, 0, 0]}>
                    {sentimentoData.map((d, i) => <Cell key={i} fill={SENT_COLORS[d.name] ?? PALETTE[i % PALETTE.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState label="sentimento_geral" />}
          </Card>
        </div>
      </div>
    </div>
  );
}
