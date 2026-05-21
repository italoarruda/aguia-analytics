"use client";

import { useMemo } from "react";
import { Topbar } from "@/components/layout/Topbar";
import { Card, KpiCard } from "@/components/ui/Card";
import { countBy, countArrayField, pct } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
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

function CustomLabel({ cx, cy, midAngle, outerRadius, percent, name }: { cx: number; cy: number; midAngle: number; outerRadius: number; percent: number; name: string }) {
  if (percent < 0.06) return null;
  const RADIAN = Math.PI / 180;
  const r = outerRadius + 28;
  const x = cx + r * Math.cos(-midAngle * RADIAN);
  const y = cy + r * Math.sin(-midAngle * RADIAN);
  return <text x={x} y={y} fill="#e8f0fe" textAnchor={x > cx ? "start" : "end"} dominantBaseline="central" fontSize={11} fontWeight={600}>{`${name} ${(percent * 100).toFixed(0)}%`}</text>;
}

function bucketHorasSemana(v: number) {
  if (v <= 20) return "até 20h"; if (v <= 35) return "21–35h"; if (v <= 50) return "36–50h";
  if (v <= 70) return "51–70h"; return "70h+";
}
const HS_ORDER = ["até 20h","21–35h","36–50h","51–70h","70h+"];

export default function MetodoPage() {
  const withAnki     = candidates.filter((c) => c.usa_anki !== undefined);
  const withChatgpt  = candidates.filter((c) => c.usa_chatgpt !== undefined);
  const withMetodo   = candidates.filter((c) => c.metodo_questoes != null && c.metodo_questoes !== "");
  const withRedes    = candidates.filter((c) => c.deletou_redes_sociais !== undefined);

  const ankiCount     = withAnki.filter((c) => c.usa_anki).length;
  const chatgptCount  = withChatgpt.filter((c) => c.usa_chatgpt).length;
  const qaqCount      = withMetodo.filter((c) => c.metodo_questoes?.includes("questao_a_questao")).length;
  const redesCount    = withRedes.filter((c) => c.deletou_redes_sociais).length;

  const metodoData = useMemo(() => countBy(withMetodo, (c) => {
    const m = c.metodo_questoes ?? "";
    if (m.includes("questao_a_questao")) return "Questão a questão";
    if (m.includes("simulado")) return "Simulado";
    if (m.includes("ambos") || m.includes("misto")) return "Ambos";
    return m;
  }), [withMetodo]);

  const ferramentasData = useMemo(() => {
    const a = candidates.filter((c) => c.usa_anki !== undefined);
    const g = candidates.filter((c) => c.usa_chatgpt !== undefined);
    const r = candidates.filter((c) => c.usa_resumo_proprio !== undefined);
    return [
      { name: "Anki", value: a.filter((c) => c.usa_anki).length },
      { name: "ChatGPT", value: g.filter((c) => c.usa_chatgpt).length },
      { name: "Resumo Próprio", value: r.filter((c) => c.usa_resumo_proprio).length },
    ].filter((d) => d.value > 0);
  }, []);

  const plataformasCursoData  = useMemo(() => countArrayField(candidates, "plataformas_curso"), []);
  const plataformasQData      = useMemo(() => countArrayField(candidates, "plataformas_questoes"), []);
  const periodoData           = useMemo(() => countBy(candidates.filter((c) => c.periodo_estudo), (c) => c.periodo_estudo), []);

  const horasSemana = useMemo(() => candidates.filter((c) => c.horas_semana != null).map((c) => c.horas_semana as number), []);
  const horasSemanaData = useMemo(() => {
    const m: Record<string, number> = {};
    for (const v of horasSemana) { const b = bucketHorasSemana(v); m[b] = (m[b] ?? 0) + 1; }
    return HS_ORDER.map((name) => ({ name, value: m[name] ?? 0 }));
  }, [horasSemana]);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar title="Métodos de Estudo" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KpiCard label="% usa Anki" value={withAnki.length > 0 ? pct(ankiCount, withAnki.length) : "—"} sub={withAnki.length > 0 ? `${ankiCount} candidatos` : "Aguardando LLM"} index={0} />
          <KpiCard label="% usa ChatGPT" value={withChatgpt.length > 0 ? pct(chatgptCount, withChatgpt.length) : "—"} sub={withChatgpt.length > 0 ? `${chatgptCount} candidatos` : "Aguardando LLM"} index={1} />
          <KpiCard label="% Questão×Questão" value={withMetodo.length > 0 ? pct(qaqCount, withMetodo.length) : "—"} sub={withMetodo.length > 0 ? `${qaqCount} candidatos` : "Aguardando LLM"} index={2} />
          <KpiCard label="% Deletou Redes" value={withRedes.length > 0 ? pct(redesCount, withRedes.length) : "—"} sub={withRedes.length > 0 ? `${redesCount} candidatos` : "Aguardando LLM"} index={3} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Método de Resolução de Questões" accent="cyan">
            {metodoData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={metodoData} cx="50%" cy="45%" outerRadius={110} innerRadius={50}
                    dataKey="value" nameKey="name" labelLine={false}
                    label={(props) => <CustomLabel {...props} />}
                  >
                    {metodoData.map((_, i) => <Cell key={i} fill={PALETTE[i]} strokeWidth={0} />)}
                  </Pie>
                  <Tooltip {...tooltipStyle} />
                  <Legend formatter={(v) => <span style={{ color: "#6a8aaa", fontSize: 12 }}>{v}</span>} />
                </PieChart>
              </ResponsiveContainer>
            ) : <EmptyState label="metodo_questoes" />}
          </Card>

          <Card title="Ferramentas de Estudo" accent="green">
            {ferramentasData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={ferramentasData} layout="vertical" margin={{ top: 4, right: 24, left: 110, bottom: 4 }}>
                  <XAxis type="number" tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={106} tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="value" name="Candidatos" radius={[0, 6, 6, 0]}>
                    {ferramentasData.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState label="usa_anki / usa_chatgpt" />}
          </Card>

          <Card title="Plataformas de Videoaulas" accent="amber">
            {plataformasCursoData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={plataformasCursoData} layout="vertical" margin={{ top: 4, right: 24, left: 120, bottom: 4 }}>
                  <XAxis type="number" tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={116} tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="value" name="Candidatos" radius={[0, 6, 6, 0]}>
                    {plataformasCursoData.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState label="plataformas_curso" />}
          </Card>

          <Card title="Plataformas de Questões" accent="pink">
            {plataformasQData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={plataformasQData} layout="vertical" margin={{ top: 4, right: 24, left: 120, bottom: 4 }}>
                  <XAxis type="number" tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={116} tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="value" name="Candidatos" radius={[0, 6, 6, 0]}>
                    {plataformasQData.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState label="plataformas_questoes" />}
          </Card>

          <Card title="Período Principal de Estudo" accent="purple">
            {periodoData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={periodoData} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="value" name="Candidatos" radius={[6, 6, 0, 0]}>
                    {periodoData.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState label="periodo_estudo" />}
          </Card>

          <Card title="Horas de Estudo por Semana" accent="orange">
            {horasSemana.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={horasSemanaData} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="value" name="Candidatos" radius={[6, 6, 0, 0]}>
                    {horasSemanaData.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState label="horas_semana" />}
          </Card>
        </div>
      </div>
    </div>
  );
}
