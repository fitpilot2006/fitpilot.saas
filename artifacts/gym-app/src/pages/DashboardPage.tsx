import { useQuery } from "@tanstack/react-query";
import { Users, UserCheck, TrendingUp, Calendar, CreditCard, Dumbbell, AlertTriangle } from "lucide-react";
import { api } from "../lib/api.js";
import { formatCurrency, formatDate, daysUntil } from "../lib/utils.js";

interface DashboardStats {
  totalMembers: number;
  activeMembers: number;
  expiredMembers: number;
  todayAttendance: number;
  monthlyRevenue: number;
  pendingPayments: number;
  totalWorkoutPlans: number;
  newMembersThisMonth: number;
}

interface Member {
  id: number;
  name: string;
  email: string;
  membershipExpiry: string;
  membershipType: string;
}

interface AttendanceDataPoint {
  date: string;
  count: number;
}

function StatCard({ icon: Icon, label, value, sub, color = "orange" }: {
  icon: React.ElementType; label: string; value: string | number; sub?: string; color?: string;
}) {
  const colorMap: Record<string, string> = {
    orange: "bg-orange-500/10 text-orange-400",
    green: "bg-green-500/10 text-green-400",
    blue: "bg-blue-500/10 text-blue-400",
    purple: "bg-purple-500/10 text-purple-400",
    red: "bg-red-500/10 text-red-400",
    yellow: "bg-yellow-500/10 text-yellow-400",
  };
  return (
    <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-400">{label}</p>
          <p className="text-2xl font-bold text-white mt-1">{value}</p>
          {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
        </div>
        <div className={`p-2.5 rounded-lg ${colorMap[color] ?? colorMap.orange}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["dashboard-stats"],
    queryFn: () => api.get("/dashboard/stats"),
  });

  const { data: expiring } = useQuery<Member[]>({
    queryKey: ["expiring-memberships"],
    queryFn: () => api.get("/dashboard/expiring-memberships"),
  });

  const { data: attendance } = useQuery<AttendanceDataPoint[]>({
    queryKey: ["attendance-chart"],
    queryFn: () => api.get("/dashboard/attendance-chart"),
  });

  if (statsLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-orange-500 border-t-transparent" />
      </div>
    );
  }

  const maxAttendance = Math.max(...(attendance?.map(a => a.count) ?? [1]), 1);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400 text-sm mt-1">Overview of your gym's performance</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Users} label="Total Members" value={stats?.totalMembers ?? 0} color="blue" />
        <StatCard icon={UserCheck} label="Active Members" value={stats?.activeMembers ?? 0} sub={`${stats?.newMembersThisMonth ?? 0} new this month`} color="green" />
        <StatCard icon={Calendar} label="Today's Attendance" value={stats?.todayAttendance ?? 0} color="orange" />
        <StatCard icon={TrendingUp} label="Monthly Revenue" value={formatCurrency(stats?.monthlyRevenue ?? 0)} color="purple" />
        <StatCard icon={CreditCard} label="Pending Payments" value={formatCurrency(stats?.pendingPayments ?? 0)} color="red" />
        <StatCard icon={AlertTriangle} label="Expired Members" value={stats?.expiredMembers ?? 0} color="yellow" />
        <StatCard icon={Dumbbell} label="Workout Plans" value={stats?.totalWorkoutPlans ?? 0} color="blue" />
        <StatCard icon={Users} label="New This Month" value={stats?.newMembersThisMonth ?? 0} color="green" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attendance chart */}
        <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
          <h2 className="text-base font-semibold text-white mb-4">Attendance (last 7 days)</h2>
          {attendance && attendance.length > 0 ? (
            <div className="flex items-end gap-2 h-32">
              {attendance.map(({ date, count }) => (
                <div key={date} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs text-slate-400">{count}</span>
                  <div
                    className="w-full rounded-t-sm bg-orange-500/70 hover:bg-orange-500 transition-colors"
                    style={{ height: `${Math.max((count / maxAttendance) * 100, 4)}%` }}
                  />
                  <span className="text-xs text-slate-500">{new Date(date).toLocaleDateString("en", { weekday: "short" })}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-500 text-sm text-center py-8">No attendance data yet</p>
          )}
        </div>

        {/* Expiring memberships */}
        <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
          <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-yellow-400" />
            Expiring Soon
          </h2>
          {expiring && expiring.length > 0 ? (
            <div className="space-y-3">
              {expiring.slice(0, 5).map(m => (
                <div key={m.id} className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-white">{m.name}</p>
                    <p className="text-xs text-slate-400">{m.membershipType}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-yellow-400">{daysUntil(m.membershipExpiry)}d left</p>
                    <p className="text-xs text-slate-500">{formatDate(m.membershipExpiry)}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-500 text-sm text-center py-8">No memberships expiring soon</p>
          )}
        </div>
      </div>
    </div>
  );
}
