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
  { href: "/overview", label: "Overview", icon: LayoutDashboard },
  { href: "/perfil", label: "Perfil", icon: Users },
  { href: "/trajetoria", label: "Trajetória", icon: TrendingUp },
  { href: "/metodo", label: "Método de Estudo", icon: BookOpen },
  { href: "/desafios", label: "Desafios", icon: AlertTriangle },
  { href: "/disciplinas", label: "Disciplinas", icon: GraduationCap },
  { href: "/plataforma", label: "Analytics da Plataforma", icon: Star },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="w-56 shrink-0 h-screen sticky top-0 flex flex-col bg-[var(--sidebar)] border-r border-[var(--border)]">
      <div className="p-4 border-b border-[var(--border)]">
        <span className="text-[var(--primary)] font-bold text-lg tracking-tight">Live Analytics</span>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">Lives com Aprovados</p>
      </div>
      <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors",
                active
                  ? "bg-[var(--primary)]/10 text-[var(--primary)] font-medium"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5"
              )}
            >
              <Icon size={16} />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-[var(--border)]">
        <p className="text-xs text-[var(--text-secondary)]">358 aprovados analisados</p>
      </div>
    </aside>
  );
}
