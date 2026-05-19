import { Link, useLocation } from "wouter";
import { clearAuth, getUser } from "../lib/auth.js";
import {
  LayoutDashboard, Users, Calendar, CreditCard, Dumbbell, Palette,
  LogOut, Menu, X, Bell, ChevronRight, QrCode, MessageSquare, Zap,
} from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/members", label: "Members", icon: Users },
  { href: "/attendance", label: "Attendance", icon: Calendar },
  { href: "/payments", label: "Payments", icon: CreditCard },
  { href: "/workout-plans", label: "Workout Plans", icon: Dumbbell },
  { href: "/staff", label: "Staff Panel", icon: Zap },
  { href: "/branding", label: "Branding Studio", icon: Palette },
  { href: "/notifications", label: "Notifications", icon: MessageSquare },
];

interface DashboardStats { pendingPayments: number; expiredMembers: number; }

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const user = getUser();

  const { data: stats } = useQuery<DashboardStats>({
    queryKey: ["dashboard-stats"],
    queryFn: () => api.get("/dashboard/stats"),
    staleTime: 60_000,
  });

  const alertCount = (stats?.expiredMembers ?? 0) > 0 ? 1 : 0;

  function handleLogout() {
    clearAuth();
    window.location.href = "/login";
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-gradient-to-b from-slate-900 to-slate-950">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-white/5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/30">
            <Dumbbell className="text-white w-4 h-4" />
          </div>
          <span className="text-lg font-bold text-white tracking-tight">GymFlow HQ</span>
        </div>
        {user && (
          <div className="mt-3 px-3 py-2 bg-white/5 rounded-lg">
            <p className="text-xs text-slate-400 truncate">{user.email}</p>
            <p className="text-xs text-orange-400 font-medium capitalize mt-0.5">{user.role?.replace("_", " ") ?? "staff"}</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = location === href || (href !== "/dashboard" && location.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group ${
                active
                  ? "bg-orange-500 text-white shadow-lg shadow-orange-500/20"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className={`w-4 h-4 flex-shrink-0 ${active ? "text-white" : "text-slate-500 group-hover:text-white"}`} />
              <span className="flex-1 truncate">{label}</span>
              {active && <ChevronRight className="w-3.5 h-3.5 opacity-60" />}
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="px-3 py-4 border-t border-white/5 space-y-1">
        {stats && (stats.pendingPayments > 0 || stats.expiredMembers > 0) && (
          <div className="px-3 py-2.5 bg-yellow-500/10 border border-yellow-500/20 rounded-xl mb-3">
            <p className="text-xs text-yellow-400 font-medium">⚠ Alerts</p>
            {stats.expiredMembers > 0 && <p className="text-xs text-slate-400 mt-0.5">{stats.expiredMembers} expired memberships</p>}
          </div>
        )}
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-all w-full"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-60 flex-shrink-0 border-r border-white/5">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative flex flex-col w-60 h-full shadow-2xl">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 z-10 text-slate-400 hover:text-white bg-white/5 rounded-lg p-1"
            >
              <X className="w-4 h-4" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top header */}
        <header className="flex items-center justify-between px-4 lg:px-6 py-3 bg-slate-900/80 backdrop-blur border-b border-white/5 flex-shrink-0">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="lg:hidden text-slate-400 hover:text-white p-1">
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-orange-500 flex items-center justify-center">
                <Dumbbell className="text-white w-3.5 h-3.5" />
              </div>
              <span className="font-bold text-white text-sm">GymFlow HQ</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
              >
                <Bell className="w-4 h-4" />
                {alertCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-72 bg-slate-800 border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden">
                  <div className="p-3 border-b border-white/5 flex items-center justify-between">
                    <p className="text-sm font-semibold text-white">Notifications</p>
                    <button onClick={() => setNotifOpen(false)} className="text-slate-500 hover:text-white p-0.5">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="p-2 space-y-1 max-h-72 overflow-y-auto">
                    {stats && stats.expiredMembers > 0 && (
                      <div className="flex gap-2 p-2.5 hover:bg-white/5 rounded-lg cursor-pointer">
                        <div className="w-2 h-2 rounded-full bg-red-400 mt-1.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-white font-medium">{stats.expiredMembers} expired memberships</p>
                          <p className="text-xs text-slate-500 mt-0.5">Renew to keep members active</p>
                        </div>
                      </div>
                    )}
                    {stats && stats.pendingPayments > 0 && (
                      <div className="flex gap-2 p-2.5 hover:bg-white/5 rounded-lg cursor-pointer">
                        <div className="w-2 h-2 rounded-full bg-amber-400 mt-1.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-white font-medium">Pending payments outstanding</p>
                          <p className="text-xs text-slate-500 mt-0.5">Review the payments page</p>
                        </div>
                      </div>
                    )}
                    {(!stats || (stats.expiredMembers === 0 && stats.pendingPayments === 0)) && (
                      <p className="text-xs text-slate-500 text-center py-4">All clear! No alerts.</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
