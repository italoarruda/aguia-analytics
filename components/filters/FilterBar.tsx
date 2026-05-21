"use client";

interface FilterBarProps {
  filters: Record<string, string>;
  options: Record<string, { label: string; values: string[] }>;
  onChange: (key: string, value: string) => void;
}

export function FilterBar({ filters, options, onChange }: FilterBarProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {Object.entries(options).map(([key, { label, values }]) => (
        <div key={key} className="flex items-center gap-1.5">
          <label className="text-xs text-[var(--text-secondary)]">{label}</label>
          <select
            value={filters[key] ?? "todos"}
            onChange={(e) => onChange(key, e.target.value)}
            className="text-xs bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] rounded-lg px-2 py-1 focus:outline-none focus:border-[var(--primary)]"
          >
            <option value="todos">Todos</option>
            {values.map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </div>
      ))}
    </div>
  );
}
