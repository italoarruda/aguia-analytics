"use client";

import { useMemo } from "react";
import { Topbar } from "@/components/layout/Topbar";
import { Card, KpiCard } from "@/components/ui/Card";
import { countBy, pct } from "@/lib/utils";
import {
  PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer,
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
      <p className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
        Aguardando extração LLM
      </p>
      <p className="text-xs" style={{ color: "var(--text-secondary)", opacity: 0.6 }}>{label}</p>
    </div>
  );
}

function CustomLabel({ cx, cy, midAngle, outerRadius, percent, name }: { cx: number; cy: number; midAngle: number; outerRadius: number; percent: number; name: string }) {
  const RADIAN = Math.PI / 180;
  const radius = outerRadius + 28;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  if (percent < 0.04) return null;
  return (
    <text x={x} y={y} fill="#e8f0fe" textAnchor={x > cx ? "start" : "end"} dominantBaseline="central" fontSize={11} fontWeight={600}>
      {`${name} ${(percent * 100).toFixed(0)}%`}
    </text>
  );
}

export default function PerfilPage() {
  const total = candidates.length;
  const femCount = candidates.filter((c) => c.sexo === "F").length;
  const withFilhos = candidates.filter((c) => c.tem_filhos !== undefined);
  const filhosCount = withFilhos.filter((c) => c.tem_filhos === true).length;
  const withEC = candidates.filter((c) => c.estado_civil != null && c.estado_civil !== "");
  const casadosCount = withEC.filter((c) => c.estado_civil?.toLowerCase().includes("casad")).length;

  const sexoData = [
    { name: "Masculino", value: total - femCount },
    { name: "Feminino", value: femCount },
  ];

  const profissaoData = useMemo(() =>
    countBy(candidates.filter((c) => c.profissao_anterior), (c) => c.profissao_anterior).slice(0, 10)
  , []);

  const estadoCivilData = useMemo(() =>
    countBy(candidates.filter((c) => c.estado_civil), (c) => c.estado_civil)
  , []);

  const modalidadeData = countBy(candidates, (c) => ({
    ampla: "Ampla", cotas: "Cotas", negro: "Negro", pcd: "PCD"
  }[c.modalidade] ?? c.modalidade));

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar title="Perfil dos Aprovados" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KpiCard label="Total Aprovados" value={total} index={0} />
          <KpiCard label="% Feminino" value={pct(femCount, total)} sub={`${femCount} mulheres`} index={1} />
          <KpiCard
            label="% com Filhos"
            value={withFilhos.length > 0 ? pct(filhosCount, withFilhos.length) : "—"}
            sub={withFilhos.length > 0 ? `${filhosCount} respondentes` : "Aguardando LLM"}
            index={2}
          />
          <KpiCard
            label="% Casados"
            value={withEC.length > 0 ? pct(casadosCount, withEC.length) : "—"}
            sub={withEC.length > 0 ? `${casadosCount} respondentes` : "Aguardando LLM"}
            index={3}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Sexo */}
          <Card title="Distribuição por Sexo" accent="cyan">
            <ResponsiveContainer width="100%" height={340}>
              <PieChart>
                <Pie data={sexoData} cx="50%" cy="45%" outerRadius={120} innerRadius={50}
                  dataKey="value" nameKey="name" labelLine={false}
                  label={(props) => <CustomLabel {...props} />}
                >
                  {sexoData.map((_, i) => <Cell key={i} fill={PALETTE[i]} strokeWidth={0} />)}
                </Pie>
                <Tooltip {...tooltipStyle} />
                <Legend formatter={(v) => <span style={{ color: "#6a8aaa", fontSize: 12 }}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </Card>

          {/* Modalidade */}
          <Card title="Modalidade de Concorrência" accent="amber">
            <ResponsiveContainer width="100%" height={340}>
              <PieChart>
                <Pie data={modalidadeData} cx="50%" cy="45%" outerRadius={120} innerRadius={50}
                  dataKey="value" nameKey="name" labelLine={false}
                  label={(props) => <CustomLabel {...props} />}
                >
                  {modalidadeData.map((_, i) => <Cell key={i} fill={PALETTE[i]} strokeWidth={0} />)}
                </Pie>
                <Tooltip {...tooltipStyle} />
                <Legend formatter={(v) => <span style={{ color: "#6a8aaa", fontSize: 12 }}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </Card>

          {/* Profissão */}
          <Card title="Profissão Anterior" accent="green">
            {profissaoData.length > 0 ? (
              <ResponsiveContainer width="100%" height={340}>
                <BarChart data={profissaoData} layout="vertical" margin={{ top: 4, right: 24, left: 150, bottom: 4 }}>
                  <XAxis type="number" tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={146} tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="value" name="Candidatos" radius={[0, 6, 6, 0]}>
                    {profissaoData.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState label="profissão_anterior" />
            )}
          </Card>

          {/* Estado Civil */}
          <Card title="Estado Civil" accent="pink">
            {estadoCivilData.length > 0 ? (
              <ResponsiveContainer width="100%" height={340}>
                <PieChart>
                  <Pie data={estadoCivilData} cx="50%" cy="45%" outerRadius={120} innerRadius={50}
                    dataKey="value" nameKey="name" labelLine={false}
                    label={(props) => <CustomLabel {...props} />}
                  >
                    {estadoCivilData.map((_, i) => <Cell key={i} fill={PALETTE[i]} strokeWidth={0} />)}
                  </Pie>
                  <Tooltip {...tooltipStyle} />
                  <Legend formatter={(v) => <span style={{ color: "#6a8aaa", fontSize: 12 }}>{v}</span>} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState label="estado_civil" />
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
