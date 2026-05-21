"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  TrendingUp,
  BookOpen,
  AlertTriangle,
  GraduationCap,
  Star,
} from "lucide-react";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/overview",     label: "Overview",            icon: LayoutDashboard, color: "#00cfff" },
  { href: "/perfil",       label: "Perfil",              icon: Users,           color: "#ec4899" },
  { href: "/trajetoria",   label: "Trajetória",          icon: TrendingUp,      color: "#f59e0b" },
  { href: "/metodo",       label: "Método de Estudo",    icon: BookOpen,        color: "#22c55e" },
  { href: "/desafios",     label: "Desafios",            icon: AlertTriangle,   color: "#f97316" },
  { href: "/disciplinas",  label: "Disciplinas",         icon: GraduationCap,   color: "#8b5cf6" },
  { href: "/plataforma",   label: "Analytics Plataforma",icon: Star,            color: "#06b6d4" },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside
      className="w-60 shrink-0 h-screen sticky top-0 flex flex-col border-r"
      style={{ background: "var(--sidebar)", borderColor: "var(--border)" }}
    >
      {/* Logo */}
      <div
        className="p-5 border-b"
        style={{
          borderColor: "var(--border)",
          background: "linear-gradient(135deg, #00cfff12 0%, #8b5cf608 100%)",
        }}
      >
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black"
            style={{
              background: "linear-gradient(135deg, #00cfff, #8b5cf6)",
              color: "#fff",
            }}
          >
            LA
          </div>
          <div>
            <p className="font-bold text-sm" style={{ color: "var(--primary)" }}>
              Live Analytics
            </p>
            <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
              Lives com Aprovados
            </p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {nav.map(({ href, label, icon: Icon, color }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150",
                active ? "font-semibold" : "font-normal"
              )}
              style={{
                background: active ? `${color}18` : "transparent",
                color: active ? color : "var(--text-secondary)",
                borderLeft: active ? `3px solid ${color}` : "3px solid transparent",
              }}
            >
              <Icon size={15} style={{ color: active ? color : "var(--text-secondary)" }} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t" style={{ borderColor: "var(--border)" }}>
        <div className="flex items-center gap-2">
          <div
            className="w-2 h-2 rounded-full animate-pulse"
            style={{ background: "var(--success)" }}
          />
          <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
            358 aprovados analisados
          </p>
        </div>
      </div>
    </aside>
  );
}
