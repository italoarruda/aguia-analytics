"use client";

import { useMemo } from "react";
import { Topbar } from "@/components/layout/Topbar";
import { Card } from "@/components/ui/Card";
import { countArrayField } from "@/lib/utils";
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
    <div className="flex items-center justify-center h-64 text-sm text-[var(--text-secondary)]">
      {message}
    </div>
  );
}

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

export default function DisciplinasPage() {
  const fortesData = useMemo(
    () => countArrayField(candidates, "disciplinas_fortes").slice(0, 15),
    []
  );

  const fracasData = useMemo(
    () => countArrayField(candidates, "disciplinas_fracas").slice(0, 15),
    []
  );

  const maxFortes = fortesData.length > 0 ? fortesData[0].value : 0;
  const maxFracas = fracasData.length > 0 ? fracasData[0].value : 0;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar title="Disciplinas — Pontos Fortes e Fracos" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {fortesData.length === 0 && fracasData.length === 0 && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--text-secondary)]">
            Os dados de disciplinas ainda não foram extraídos pelo LLM. As análises abaixo estarão disponíveis após a extração.
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pontos Fortes */}
          <Card title="Disciplinas — Pontos Fortes (mais citadas)">
            {fortesData.length > 0 ? (
              <ResponsiveContainer width="100%" height={480}>
                <BarChart
                  data={fortesData}
                  layout="vertical"
                  margin={{ top: 4, right: 24, left: 160, bottom: 4 }}
                >
                  <XAxis
                    type="number"
                    domain={[0, maxFortes + 1]}
                    tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={156}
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
              <EmptyState message="Dado de disciplinas fortes ainda não extraído pelo LLM." />
            )}
          </Card>

          {/* Pontos Fracos */}
          <Card title="Disciplinas — Pontos Fracos (mais citadas)">
            {fracasData.length > 0 ? (
              <ResponsiveContainer width="100%" height={480}>
                <BarChart
                  data={fracasData}
                  layout="vertical"
                  margin={{ top: 4, right: 24, left: 160, bottom: 4 }}
                >
                  <XAxis
                    type="number"
                    domain={[0, maxFracas + 1]}
                    tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={156}
                    tick={{ fontSize: 11, fill: "var(--text-secondary)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip {...tooltipProps} />
                  <Bar
                    dataKey="value"
                    name="Citações"
                    fill="#e85d04"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState message="Dado de disciplinas fracas ainda não extraído pelo LLM." />
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
