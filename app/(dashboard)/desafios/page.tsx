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

const PALETTE = ["#ec4899","#f97316","#f59e0b","#8b5cf6","#00cfff","#22c55e","#06b6d4","#84cc16"];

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
  const R = Math.PI / 180, r = outerRadius + 28;
  const x = cx + r * Math.cos(-midAngle * R), y = cy + r * Math.sin(-midAngle * R);
  return <text x={x} y={y} fill="#e8f0fe" textAnchor={x > cx ? "start" : "end"} dominantBaseline="central" fontSize={11} fontWeight={600}>{`${name} ${(percent * 100).toFixed(0)}%`}</text>;
}

export default function DesafiosPage() {
  const withFilhos       = candidates.filter((c) => c.tem_filhos !== undefined);
  const withDesistencia  = candidates.filter((c) => c.mencionou_desistencia !== undefined);
  const withDesafios     = candidates.filter((c) => c.desafios?.length);

  const filhosCount      = withFilhos.filter((c) => c.tem_filhos).length;
  const desistenciaCount = withDesistencia.filter((c) => c.mencionou_desistencia).length;
  const militarCount     = withDesafios.filter((c) => c.desafios?.includes("rotina_militar")).length;
  const mudancaCount     = withDesafios.filter((c) => c.desafios?.includes("mudanca_cidade")).length;

  const desafiosData = useMemo(() =>
    countArrayField(candidates, "desafios").map((d) => ({
      name: DESAFIO_LABELS[d.name] ?? d.name,
      value: d.value,
    }))
  , []);

  const desistenciaData = useMemo(() => {
    if (!withDesistencia.length) return [];
    return [
      { name: "Sim", value: desistenciaCount },
      { name: "Não", value: withDesistencia.length - desistenciaCount },
    ].filter((d) => d.value > 0);
  }, [withDesistencia, desistenciaCount]);

  const situacaoFamiliarData = useMemo(() => [
    { name: "Com filhos", value: withFilhos.filter((c) => c.tem_filhos).length },
    { name: "Sem filhos", value: withFilhos.filter((c) => !c.tem_filhos).length },
  ].filter((d) => d.value > 0), [withFilhos]);

  const estadoCivilData = useMemo(() =>
    countBy(candidates.filter((c) => c.estado_civil), (c) => c.estado_civil)
  , []);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar title="Desafios e Obstáculos" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KpiCard label="% com Filhos" value={withFilhos.length > 0 ? pct(filhosCount, withFilhos.length) : "—"} sub={withFilhos.length > 0 ? `${filhosCount} candidatos` : "Aguardando LLM"} index={1} />
          <KpiCard label="% mencionou desistir" value={withDesistencia.length > 0 ? pct(desistenciaCount, withDesistencia.length) : "—"} sub={withDesistencia.length > 0 ? `${desistenciaCount} candidatos` : "Aguardando LLM"} index={0} />
          <KpiCard label="Rotina Militar" value={withDesafios.length > 0 ? pct(militarCount, withDesafios.length) : "—"} sub={withDesafios.length > 0 ? `${militarCount} candidatos` : "Aguardando LLM"} index={4} />
          <KpiCard label="Mudança de Cidade" value={withDesafios.length > 0 ? pct(mudancaCount, withDesafios.length) : "—"} sub={withDesafios.length > 0 ? `${mudancaCount} candidatos` : "Aguardando LLM"} index={2} />
        </div>

        <Card title="Principais Desafios Enfrentados" accent="orange">
          {desafiosData.length > 0 ? (
            <ResponsiveContainer width="100%" height={380}>
              <BarChart data={desafiosData} layout="vertical" margin={{ top: 4, right: 24, left: 185, bottom: 4 }}>
                <XAxis type="number" tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={181} tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="value" name="Candidatos" radius={[0, 6, 6, 0]}>
                  {desafiosData.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyState label="desafios" />}
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Pensou em Desistir?" accent="pink">
            {desistenciaData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={desistenciaData} cx="50%" cy="45%" outerRadius={110} innerRadius={50}
                    dataKey="value" nameKey="name" labelLine={false}
                    label={(props) => <CustomLabel {...props} />}
                  >
                    {desistenciaData.map((_, i) => <Cell key={i} fill={PALETTE[i]} strokeWidth={0} />)}
                  </Pie>
                  <Tooltip {...tooltipStyle} />
                  <Legend formatter={(v) => <span style={{ color: "#6a8aaa", fontSize: 12 }}>{v}</span>} />
                </PieChart>
              </ResponsiveContainer>
            ) : <EmptyState label="mencionou_desistencia" />}
          </Card>

          <Card title="Situação Familiar" accent="cyan">
            {situacaoFamiliarData.length > 0 ? (
              <div className="space-y-6">
                <ResponsiveContainer width="100%" height={130}>
                  <BarChart data={situacaoFamiliarData} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                    <Tooltip {...tooltipStyle} />
                    <Bar dataKey="value" name="Candidatos" radius={[6, 6, 0, 0]}>
                      {situacaoFamiliarData.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                {estadoCivilData.length > 0 && (
                  <ResponsiveContainer width="100%" height={130}>
                    <BarChart data={estadoCivilData} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                      <Tooltip {...tooltipStyle} />
                      <Bar dataKey="value" name="Candidatos" radius={[6, 6, 0, 0]}>
                        {estadoCivilData.map((_, i) => <Cell key={i} fill={PALETTE[(i + 2) % PALETTE.length]} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            ) : <EmptyState label="tem_filhos / estado_civil" />}
          </Card>
        </div>
      </div>
    </div>
  );
}
