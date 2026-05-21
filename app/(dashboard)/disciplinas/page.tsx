"use client";

import { useMemo } from "react";
import { Topbar } from "@/components/layout/Topbar";
import { Card } from "@/components/ui/Card";
import { countArrayField } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import type { Candidate } from "@/lib/types";
import candidatesRaw from "@/public/data/candidates.json";

const candidates = candidatesRaw as Candidate[];

const FORTES_COLORS = ["#22c55e","#16a34a","#15803d","#166534","#14532d","#4ade80","#86efac","#bbf7d0","#dcfce7","#f0fdf4","#34d399","#6ee7b7","#a7f3d0","#d1fae5","#ecfdf5"];
const FRACAS_COLORS = ["#ef4444","#dc2626","#b91c1c","#991b1b","#7f1d1d","#f87171","#fca5a5","#fecaca","#fee2e2","#fef2f2","#f97316","#fb923c","#fdba74","#fed7aa","#ffedd5"];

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
    <div className="flex flex-col items-center justify-center h-64 gap-2">
      <div className="text-3xl">📊</div>
      <p className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>Aguardando extração LLM</p>
      <p className="text-xs" style={{ color: "var(--text-secondary)", opacity: 0.6 }}>{label}</p>
    </div>
  );
}

export default function DisciplinasPage() {
  const fortesData = useMemo(() => countArrayField(candidates, "disciplinas_fortes").slice(0, 15), []);
  const fracasData = useMemo(() => countArrayField(candidates, "disciplinas_fracas").slice(0, 15), []);

  const maxFortes = fortesData[0]?.value ?? 0;
  const maxFracas = fracasData[0]?.value ?? 0;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar title="Disciplinas — Pontos Fortes e Fracos" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Summary strip */}
        {(fortesData.length > 0 || fracasData.length > 0) && (
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl p-4 border" style={{ background: "var(--grad-green)", borderColor: "var(--success)44", borderTop: "2px solid var(--success)" }}>
              <p className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: "var(--success)" }}>Disciplina + forte</p>
              <p className="text-2xl font-black" style={{ color: "var(--success)" }}>{fortesData[0]?.name ?? "—"}</p>
              <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>{fortesData[0]?.value ?? 0} citações</p>
            </div>
            <div className="rounded-xl p-4 border" style={{ background: "var(--grad-orange)", borderColor: "var(--danger)44", borderTop: "2px solid var(--danger)" }}>
              <p className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: "var(--danger)" }}>Disciplina + difícil</p>
              <p className="text-2xl font-black" style={{ color: "var(--danger)" }}>{fracasData[0]?.name ?? "—"}</p>
              <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>{fracasData[0]?.value ?? 0} citações</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Pontos Fortes — mais citadas" accent="green">
            {fortesData.length > 0 ? (
              <ResponsiveContainer width="100%" height={500}>
                <BarChart data={fortesData} layout="vertical" margin={{ top: 4, right: 24, left: 170, bottom: 4 }}>
                  <XAxis type="number" domain={[0, maxFortes + 1]} tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={166} tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="value" name="Citações" radius={[0, 6, 6, 0]}>
                    {fortesData.map((_, i) => <Cell key={i} fill={FORTES_COLORS[i % FORTES_COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState label="disciplinas_fortes" />}
          </Card>

          <Card title="Pontos Fracos — mais citadas" accent="orange">
            {fracasData.length > 0 ? (
              <ResponsiveContainer width="100%" height={500}>
                <BarChart data={fracasData} layout="vertical" margin={{ top: 4, right: 24, left: 170, bottom: 4 }}>
                  <XAxis type="number" domain={[0, maxFracas + 1]} tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={166} tick={{ fontSize: 11, fill: "#6a8aaa" }} axisLine={false} tickLine={false} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="value" name="Citações" radius={[0, 6, 6, 0]}>
                    {fracasData.map((_, i) => <Cell key={i} fill={FRACAS_COLORS[i % FRACAS_COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState label="disciplinas_fracas" />}
          </Card>
        </div>
      </div>
    </div>
  );
}
