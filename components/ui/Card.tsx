"use client";
import { cn } from "@/lib/utils";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
}

export function Card({ children, className, title }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border p-4",
        "bg-[var(--surface)] border-[var(--border)]",
        className
      )}
    >
      {title && (
        <h3 className="text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wide mb-3">
          {title}
        </h3>
      )}
      {children}
    </div>
  );
}

interface KpiCardProps {
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
}

export function KpiCard({ label, value, sub, color }: KpiCardProps) {
  return (
    <div className="rounded-xl border bg-[var(--surface)] border-[var(--border)] p-4 flex flex-col gap-1">
      <span className="text-xs text-[var(--text-secondary)] uppercase tracking-wide">{label}</span>
      <span
        className="text-3xl font-bold"
        style={{ color: color ?? "var(--primary)" }}
      >
        {value}
      </span>
      {sub && <span className="text-xs text-[var(--text-secondary)]">{sub}</span>}
    </div>
  );
}
