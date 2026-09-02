import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "@/auth/AuthContext";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface NavItem {
  to: string;
  label: string;
}

const PLANNER_NAV: NavItem[] = [
  { to: "/planner", label: "Planbord" },
  { to: "/planner/klanten", label: "Klanten" },
  { to: "/planner/jobs", label: "Jobs" },
  { to: "/planner/medewerkers", label: "Medewerkers" },
  { to: "/planner/suggesties", label: "Dagplanning genereren" },
];

const MEDEWERKER_NAV: NavItem[] = [
  { to: "/mijn-dag", label: "Mijn dag" },
  { to: "/komende-dagen", label: "Komende dagen" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { employee, logout } = useAuth();
  const navItems = employee?.rol === "planner" ? PLANNER_NAV : MEDEWERKER_NAV;

  return (
    <div className="min-h-screen bg-muted/20">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
          <span className="truncate font-semibold">Plaagdierbeheersing Planning</span>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {employee?.naam} ({employee?.rol})
            </span>
            <Button variant="outline" size="sm" onClick={logout}>
              Uitloggen
            </Button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/planner"}
              className={({ isActive }) =>
                cn(
                  "shrink-0 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted",
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
