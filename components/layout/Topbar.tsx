"use client";
import { Sun, Moon } from "lucide-react";
import { useEffect, useState } from "react";

export function Topbar({ title }: { title: string }) {
  const [dark, setDark] = useState(true);

  useEffect(() => {
    document.documentElement.classList.toggle("light", !dark);
  }, [dark]);

  return (
    <header className="h-12 flex items-center justify-between px-6 border-b border-[var(--border)] bg-[var(--surface)] shrink-0">
      <h1 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h1>
      <button
        onClick={() => setDark(!dark)}
        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5 transition-colors"
      >
        {dark ? <Sun size={16} /> : <Moon size={16} />}
      </button>
    </header>
  );
}
