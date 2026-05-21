"use client";
import { cn } from "@/lib/utils";

const accentMap: Record<string, { border: string; bg: string; glow: string; color: string }> = {
  cyan:   { border: "var(--primary)",  bg: "var(--grad-cyan)",   glow: "var(--glow-cyan)",  color: "var(--primary)" },
  pink:   { border: "var(--pink)",     bg: "var(--grad-pink)",   glow: "var(--glow-pink)",  color: "var(--pink)" },
  amber:  { border: "var(--warning)",  bg: "var(--grad-amber)",  glow: "var(--glow-amber)", color: "var(--warning)" },
  green:  { border: "var(--success)",  bg: "var(--grad-green)",  glow: "none",              color: "var(--success)" },
  purple: { border: "var(--purple)",   bg: "var(--grad-purple)", glow: "none",              color: "var(--purple)" },
  orange: { border: "var(--orange)",   bg: "var(--grad-orange)", glow: "none",              color: "var(--orange)" },
};

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  accent?: keyof typeof accentMap;
}

export function Card({ children, className, title, accent }: CardProps) {
  const a = accent ? accentMap[accent] : null;
  return (
    <div
      className={cn("rounded-xl border p-5", className)}
      style={{
        background: a ? a.bg : "var(--surface)",
        border: `1px solid ${a ? a.border + "55" : "var(--border)"}`,
        borderTop: a ? `2px solid ${a.border}` : undefined,
        boxShadow: a ? a.glow : undefined,
      }}
    >
      {title && (
        <h3
          className="text-xs font-bold uppercase tracking-widest mb-4"
          style={{ color: a ? a.color : "var(--text-secondary)" }}
        >
          {title}
        </h3>
      )}
      {children}
    </div>
  );
}

const kpiAccents = ["cyan", "pink", "amber", "green", "purple", "orange"] as const;

interface KpiCardProps {
  label: string;
  value: string | number;
  sub?: string;
  accent?: keyof typeof accentMap;
  index?: number;
}

export function KpiCard({ label, value, sub, accent, index = 0 }: KpiCardProps) {
  const key = accent ?? kpiAccents[index % kpiAccents.length];
  const a = accentMap[key];
  return (
    <div
      className="rounded-xl p-4 flex flex-col gap-1.5 relative overflow-hidden"
      style={{
        background: a.bg,
        border: `1px solid ${a.border}44`,
        borderTop: `2px solid ${a.border}`,
        boxShadow: a.glow,
      }}
    >
      <div
        className="absolute inset-0 opacity-5 rounded-xl"
        style={{ background: a.border }}
      />
      <span className="text-xs font-semibold uppercase tracking-wider relative" style={{ color: a.color }}>
        {label}
      </span>
      <span className="text-3xl font-black relative" style={{ color: a.color }}>
        {value}
      </span>
      {sub && (
        <span className="text-xs relative" style={{ color: "var(--text-secondary)" }}>
          {sub}
        </span>
      )}
    </div>
  );
}
