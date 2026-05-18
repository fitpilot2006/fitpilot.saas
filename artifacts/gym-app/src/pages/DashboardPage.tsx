import { useQuery } from "@tanstack/react-query";
import {
  Users, UserCheck, TrendingUp, Calendar, CreditCard, Dumbbell,
  AlertTriangle, Activity, ArrowUpRight, Copy, CheckCheck, RefreshCw,
} from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import { api } from "../lib/api.js";
import { formatCurrency, formatDate, daysUntil } from "../lib/utils.js";
import { useState } from "react";

interface DashboardStats {
  totalMembers: number; activeMembers: number; expiredMembers: number;
  todayAttendance: number; monthlyRevenue: number; pendingPayments: number;
  totalWorkoutPlans: number; newMembersThisMonth: number; memberJoinCode?: string;
}
interface Member { id: number; name: string; email: string; membershipExpiry: string; membershipType: string; }
interface DataPoint { date: string; count: number; }
interface RevenuePoint { month: string; revenue: number; }

function StatCard({ icon: Icon, label, value, sub, color = "orange", trend }: {
  icon: React.ElementType; label: string; value: string | number; sub?: string; color?: string; trend?: string;
}) {
  const cfg: Record<string, { bg: string; text: string; glow: string }> = {
    orange: { bg: "bg-orange-500/10", text: "text-orange-400", glow: "shadow-orange-500/10" },
    green:  { bg: "bg-emerald-500/10", text: "text-emerald-400", glow: "shadow-emerald-500/10" },
    blue:   { bg: "bg-blue-500/10", text: "text-blue-400", glow: "shadow-blue-500/10" },
    purple: { bg: "bg-violet-500/10", text: "text-violet-400", glow: "shadow-violet-500/10" },
    red:    { bg: "bg-red-500/10", text: "text-red-400", glow: "shadow-red-500/10" },
    yellow: { bg: "bg-amber-500/10", text: "text-amber-400", glow: "shadow-amber-500/10" },
  };
  const c = cfg[color] ?? cfg.orange;
  return (
    <div className={`bg-slate-800/60 backdrop-blur border border-white/5 rounded-2xl p-5 hover:border-white/10 transition-all shadow-lg ${c.glow}`}>
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">{label}</p>
          <p className="text-2xl font-bold text-white mt-1.5 tabular-nums">{value}</p>
          {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
        </div>
        <div className={`p-2.5 rounded-xl ${c.bg} flex-shrink-0`}>
          <Icon className={`w-5 h-5 ${c.text}`} />
        </div>
      </div>
      {trend && (
        <div className="mt-3 flex items-center gap-1 text-xs text-emerald-400">
          <ArrowUpRight className="w-3.5 h-3.5" />
          <span>{trend}</span>
        </div>
      )}
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) {
    return (
      <div className="bg-slate-800 border border-white/10 rounded-xl px-3 py-2 shadow-xl">
        <p className="text-xs text-slate-400">{label}</p>
        <p className="text-sm font-bold text-white mt-0.5">{payload[0].value}</p>
      </div>
    );
  }
  return null;
};

export default function DashboardPage() {
  const [copied, setCopied] = useState(false);

  const { data: stats, isLoading: statsLoading, refetch } = useQuery<DashboardStats>({
    queryKey: ["dashboard-stats"],
    queryFn: () => api.get("/dashboard/stats"),
    refetchInterval: 60_000,
  });
  const { data: expiring } = useQuery<Member[]>({
    queryKey: ["expiring-memberships"],
    queryFn: () => api.get("/dashboard/expiring-memberships"),
  });
  const { data: attendance } = useQuery<DataPoint[]>({
    queryKey: ["attendance-chart"],
    queryFn: () => api.get("/dashboard/attendance-chart"),
  });
  const { data: revenue } = useQuery<RevenuePoint[]>({
    queryKey: ["revenue-chart"],
    queryFn: () => api.get("/dashboard/revenue-chart"),
    staleTime: 300_000,
  });

  function copyCode() {
    if (stats?.memberJoinCode) {
      navigator.clipboard.writeText(stats.memberJoinCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  if (statsLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-slate-800/60 rounded-2xl h-28" />
          ))}
        </div>
      </div>
    );
  }

  const chartAttendance = attendance?.map(a => ({
    name: new Date(a.date).toLocaleDateString("en", { weekday: "short" }),
    value: a.count,
  })) ?? [];

  const chartRevenue = revenue?.map(r => ({ name: r.month, value: r.revenue })) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
          </p>
        </div>
        <button onClick={() => refetch()} className="flex items-center gap-2 text-xs text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 px-3 py-2 rounded-lg transition-all">
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {/* Member Join Code Banner */}
      {stats?.memberJoinCode && (
        <div className="bg-gradient-to-r from-orange-500/15 to-amber-500/10 border border-orange-500/25 rounded-2xl p-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-orange-400 uppercase tracking-wider">Member Join Code</p>
            <p className="text-xl font-bold text-white font-mono mt-0.5 tracking-widest">{stats.memberJoinCode}</p>
            <p className="text-xs text-slate-400 mt-0.5">Share with new members to join your gym</p>
          </div>
          <button
            onClick={copyCode}
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium px-4 py-2 rounded-xl transition-all shadow-lg shadow-orange-500/20 flex-shrink-0"
          >
            {copied ? <CheckCheck className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={Users} label="Total Members" value={stats?.totalMembers ?? 0} color="blue" sub={`${stats?.newMembersThisMonth ?? 0} new this month`} />
        <StatCard icon={UserCheck} label="Active Members" value={stats?.activeMembers ?? 0} color="green" trend={`${stats?.newMembersThisMonth ?? 0} joined this month`} />
        <StatCard icon={Calendar} label="Today's Check-ins" value={stats?.todayAttendance ?? 0} color="orange" />
        <StatCard icon={TrendingUp} label="Monthly Revenue" value={formatCurrency(stats?.monthlyRevenue ?? 0)} color="purple" />
        <StatCard icon={CreditCard} label="Pending Revenue" value={formatCurrency(stats?.pendingPayments ?? 0)} color="yellow" />
        <StatCard icon={AlertTriangle} label="Expired Members" value={stats?.expiredMembers ?? 0} color="red" />
        <StatCard icon={Dumbbell} label="Workout Plans" value={stats?.totalWorkoutPlans ?? 0} color="blue" />
        <StatCard icon={Activity} label="Attendance Rate" value={`${stats?.totalMembers ? Math.round((stats.todayAttendance / stats.totalMembers) * 100) : 0}%`} color="green" />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Attendance Chart */}
        <div className="bg-slate-800/60 backdrop-blur border border-white/5 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-sm font-semibold text-white">Attendance — Last 7 Days</h2>
              <p className="text-xs text-slate-500 mt-0.5">Daily check-in count</p>
            </div>
            <div className="p-2 bg-orange-500/10 rounded-lg">
              <Activity className="w-4 h-4 text-orange-400" />
            </div>
          </div>
          {chartAttendance.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={chartAttendance} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="attendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
                <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="value" stroke="#f97316" strokeWidth={2} fill="url(#attendGrad)" dot={{ fill: "#f97316", r: 3, strokeWidth: 0 }} activeDot={{ r: 5, strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[180px] flex items-center justify-center text-slate-600 text-sm">No attendance data yet</div>
          )}
        </div>

        {/* Revenue Chart */}
        <div className="bg-slate-800/60 backdrop-blur border border-white/5 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-sm font-semibold text-white">Revenue — Last 6 Months</h2>
              <p className="text-xs text-slate-500 mt-0.5">Collected payments</p>
            </div>
            <div className="p-2 bg-violet-500/10 rounded-lg">
              <TrendingUp className="w-4 h-4 text-violet-400" />
            </div>
          </div>
          {chartRevenue.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={chartRevenue} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff08" />
                <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[180px] flex items-center justify-center text-slate-600 text-sm">No revenue data yet</div>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Expiring Memberships */}
        <div className="bg-slate-800/60 backdrop-blur border border-white/5 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-white">Expiring Soon</h2>
            {expiring && expiring.length > 0 && (
              <span className="ml-auto text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full">{expiring.length}</span>
            )}
          </div>
          {expiring && expiring.length > 0 ? (
            <div className="space-y-3">
              {expiring.slice(0, 6).map(m => {
                const days = daysUntil(m.membershipExpiry);
                return (
                  <div key={m.id} className="flex items-center justify-between py-1.5 border-b border-white/5 last:border-0">
                    <div>
                      <p className="text-sm font-medium text-white">{m.name}</p>
                      <p className="text-xs text-slate-500 capitalize">{m.membershipType}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-semibold ${days <= 3 ? "text-red-400" : days <= 7 ? "text-amber-400" : "text-slate-300"}`}>
                        {days <= 0 ? "Expired" : `${days}d left`}
                      </p>
                      <p className="text-xs text-slate-500">{formatDate(m.membershipExpiry)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <CheckCheck className="w-8 h-8 text-emerald-400 mb-2" />
              <p className="text-sm text-slate-400">No memberships expiring soon</p>
            </div>
          )}
        </div>

        {/* Quick Stats */}
        <div className="bg-slate-800/60 backdrop-blur border border-white/5 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-white mb-4">Membership Breakdown</h2>
          <div className="space-y-3">
            {[
              { label: "Active", value: stats?.activeMembers ?? 0, total: stats?.totalMembers ?? 1, color: "bg-emerald-500" },
              { label: "Expired", value: stats?.expiredMembers ?? 0, total: stats?.totalMembers ?? 1, color: "bg-red-500" },
              { label: "New This Month", value: stats?.newMembersThisMonth ?? 0, total: stats?.totalMembers ?? 1, color: "bg-blue-500" },
            ].map(({ label, value, total, color }) => (
              <div key={label}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs text-slate-400">{label}</span>
                  <span className="text-xs font-semibold text-white">{value}</span>
                </div>
                <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${color} rounded-full transition-all duration-500`}
                    style={{ width: `${total > 0 ? Math.min((value / total) * 100, 100) : 0}%` }}
                  />
                </div>
              </div>
            ))}
            <div className="mt-4 pt-4 border-t border-white/5 grid grid-cols-2 gap-3">
              <div className="bg-white/5 rounded-xl p-3 text-center">
                <p className="text-xs text-slate-400">Pending Revenue</p>
                <p className="text-base font-bold text-amber-400 mt-0.5">{formatCurrency(stats?.pendingPayments ?? 0)}</p>
              </div>
              <div className="bg-white/5 rounded-xl p-3 text-center">
                <p className="text-xs text-slate-400">This Month</p>
                <p className="text-base font-bold text-emerald-400 mt-0.5">{formatCurrency(stats?.monthlyRevenue ?? 0)}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
