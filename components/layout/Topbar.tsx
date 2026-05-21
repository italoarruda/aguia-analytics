"use client";
import { Sun, Moon } from "lucide-react";
import { useEffect, useState } from "react";

export function Topbar({ title }: { title: string }) {
  const [dark, setDark] = useState(true);

  useEffect(() => {
    document.documentElement.classList.toggle("light", !dark);
  }, [dark]);

  return (
    <header
      className="h-14 flex items-center justify-between px-6 shrink-0 border-b"
      style={{
        background: "linear-gradient(90deg, var(--surface) 0%, var(--surface-2) 100%)",
        borderColor: "var(--border)",
      }}
    >
      <h1
        className="text-base font-bold tracking-tight"
        style={{ color: "var(--text-primary)" }}
      >
        {title}
      </h1>
      <button
        onClick={() => setDark(!dark)}
        className="p-2 rounded-lg transition-colors"
        style={{ color: "var(--text-secondary)" }}
      >
        {dark ? <Sun size={16} /> : <Moon size={16} />}
      </button>
    </header>
  );
}
