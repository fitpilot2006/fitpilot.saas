import { useQuery } from "@tanstack/react-query";
import { useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";
import {
  Download, Calendar, CreditCard, Dumbbell,
  Activity, CheckCircle, AlertCircle, LogOut, User,
  Shield, Clock, ArrowRight,
} from "lucide-react";
import { getUser, clearAuth } from "../lib/auth.js";
import { api } from "../lib/api.js";
import { formatDate, daysUntil } from "../lib/utils.js";
import { useLocation } from "wouter";

interface Member {
  id: number; name: string; email: string; phone: string;
  membershipType: string; membershipExpiry: string; status: string;
  joinedAt: string; qrToken: string | null; workoutPlanId: number | null;
}
interface Attendance { id: number; memberId: number; memberName: string; checkInAt: string; }
interface Payment { id: number; memberId: number; amount: number; status: string; description: string | null; dueDate: string; paidAt: string | null; }
interface WorkoutPlan { id: number; name: string; description: string | null; level: string; durationWeeks: number; }
interface Branding { gymName: string; logoUrl: string | null; primaryColor: string; }

const TYPE_COLORS: Record<string, string> = {
  vip: "text-amber-400 bg-amber-500/15 border-amber-500/25",
  premium: "text-violet-400 bg-violet-500/15 border-violet-500/25",
  standard: "text-blue-400 bg-blue-500/15 border-blue-500/25",
  basic: "text-slate-400 bg-slate-600/30 border-slate-500/25",
};

export default function MemberPortalPage() {
  const [, navigate] = useLocation();
  const user = getUser();
  const qrRef = useRef<HTMLDivElement>(null);

  const { data: members = [], isLoading } = useQuery<Member[]>({
    queryKey: ["members", ""],
    queryFn: () => api.get("/members"),
  });
  const { data: attendance = [] } = useQuery<Attendance[]>({
    queryKey: ["attendance"],
    queryFn: () => api.get("/attendance"),
  });
  const { data: payments = [] } = useQuery<Payment[]>({
    queryKey: ["payments"],
    queryFn: () => api.get("/payments"),
  });
  const { data: workoutPlans = [] } = useQuery<WorkoutPlan[]>({
    queryKey: ["workout-plans"],
    queryFn: () => api.get("/workout-plans"),
  });
  const { data: branding } = useQuery<Branding>({
    queryKey: ["branding"],
    queryFn: () => api.get("/branding"),
    staleTime: 300_000,
  });

  const member = members.find(m => m.email === user?.email);
  const myAttendance = attendance.filter(a => a.memberId === member?.id);
  const myPayments = payments.filter(p => p.memberId === member?.id);
  const myPlan = workoutPlans.find(w => w.id === member?.workoutPlanId);

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const visitsThisMonth = myAttendance.filter(a => new Date(a.checkInAt) >= monthStart).length;
  const expiryDays = member ? daysUntil(member.membershipExpiry) : 0;
  const isExpired = expiryDays < 0;
  const isExpiringSoon = !isExpired && expiryDays <= 7;

  const primary = branding?.primaryColor ?? "#7c3aed";
  const gymName = branding?.gymName ?? "Your Gym";

  function downloadQR() {
    const canvas = qrRef.current?.querySelector("canvas") as HTMLCanvasElement | null;
    if (!canvas || !member) return;
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `${member.name.replace(/\s+/g, "_")}_MemberQR.png`;
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  }

  if (isLoading) return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center">
      <div className="text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center" style={{ background: primary }}>
          <Dumbbell className="w-6 h-6 text-white animate-pulse" />
        </div>
        <p className="text-slate-400 text-sm">Loading your portal...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-900 fade-up">
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 bg-slate-900 lg:bg-slate-900/90 lg:backdrop-blur-xl border-b border-white/5">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {branding?.logoUrl ? (
              <img src={branding.logoUrl} alt={gymName} className="w-8 h-8 rounded-xl object-cover" />
            ) : (
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: primary }}>
                <Dumbbell className="w-4 h-4 text-white" />
              </div>
            )}
            <div>
              <p className="text-xs font-bold text-white leading-tight">{gymName}</p>
              <p className="text-xs text-slate-500 leading-tight">Member Portal</p>
            </div>
          </div>
          <button
            onClick={() => { clearAuth(); navigate("/login"); }}
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-white/5"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign out
          </button>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-6 space-y-4">
        {!member ? (
          <div className="bg-amber-500/10 border border-amber-500/25 rounded-2xl p-6 text-center">
            <AlertCircle className="w-10 h-10 text-amber-400 mx-auto mb-3" />
            <p className="text-white font-semibold">Member profile not found</p>
            <p className="text-slate-400 text-sm mt-1">Contact your gym admin to link your account.</p>
          </div>
        ) : (
          <>
            {/* Membership Card */}
            <div
              className="relative overflow-hidden rounded-3xl p-5"
              style={{
                background: `linear-gradient(135deg, ${primary}30 0%, ${primary}10 50%, transparent 100%)`,
                border: `1px solid ${primary}30`,
              }}
            >
              {/* Card decorative circles */}
              <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full opacity-10" style={{ background: primary }} />
              <div className="absolute -bottom-8 -left-8 w-28 h-28 rounded-full opacity-5" style={{ background: primary }} />

              <div className="relative flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  {/* Status badges */}
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                      member.status === "active" ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" :
                      "bg-red-500/20 text-red-400 border-red-500/30"
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${member.status === "active" ? "bg-emerald-400" : "bg-red-400"}`} />
                      {member.status === "active" ? "Active" : "Inactive"}
                    </span>
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border capitalize ${TYPE_COLORS[member.membershipType] ?? TYPE_COLORS.basic}`}>
                      {member.membershipType}
                    </span>
                  </div>

                  {/* Name */}
                  <h2 className="text-xl font-bold text-white leading-tight truncate">{member.name}</h2>
                  <p className="text-xs text-slate-400 mt-0.5 truncate">{member.email}</p>

                  {/* Expiry */}
                  <div className={`mt-3 flex items-center gap-1.5 text-xs ${
                    isExpired ? "text-red-400" : isExpiringSoon ? "text-amber-400" : "text-slate-400"
                  }`}>
                    <Calendar className="w-3.5 h-3.5" />
                    {isExpired ? "Expired" : "Expires"} {formatDate(member.membershipExpiry)}
                    {isExpiringSoon && <span className="font-semibold">— {expiryDays}d left!</span>}
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                    <User className="w-3.5 h-3.5" />
                    Member since {formatDate(member.joinedAt)}
                  </div>
                </div>

                {/* QR Code */}
                <div ref={qrRef} className="flex flex-col items-center gap-2 flex-shrink-0">
                  <div className="bg-white p-2.5 rounded-2xl shadow-xl">
                    <QRCodeCanvas
                      value={member.qrToken ?? `MEMBER-${member.id}`}
                      size={88}
                      level="M"
                      includeMargin={false}
                    />
                  </div>
                  <button onClick={downloadQR}
                    className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border transition-all"
                    style={{ color: primary, borderColor: `${primary}40`, background: `${primary}10` }}>
                    <Download className="w-3 h-3" /> Save QR
                  </button>
                </div>
              </div>
            </div>

            {/* Expiry Alert */}
            {(isExpired || isExpiringSoon) && (
              <div className={`rounded-2xl p-4 border flex items-center gap-3 ${
                isExpired ? "bg-red-500/10 border-red-500/25" : "bg-amber-500/10 border-amber-500/25"
              }`}>
                <AlertCircle className={`w-5 h-5 flex-shrink-0 ${isExpired ? "text-red-400" : "text-amber-400"}`} />
                <div className="flex-1">
                  <p className={`text-sm font-semibold ${isExpired ? "text-red-400" : "text-amber-400"}`}>
                    {isExpired ? "Membership expired" : `${expiryDays} day${expiryDays !== 1 ? "s" : ""} until expiry`}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">Contact the gym to renew.</p>
                </div>
                <ArrowRight className={`w-4 h-4 flex-shrink-0 ${isExpired ? "text-red-400" : "text-amber-400"}`} />
              </div>
            )}

            {/* Stats Row */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "This Month", value: visitsThisMonth, icon: Activity, color: "text-emerald-400", bg: "bg-emerald-500/10" },
                { label: "Total Visits", value: myAttendance.length, icon: CheckCircle, color: "text-blue-400", bg: "bg-blue-500/10" },
                {
                  label: "Days Left",
                  value: isExpired ? "0" : expiryDays,
                  icon: Clock,
                  color: isExpired ? "text-red-400" : isExpiringSoon ? "text-amber-400" : "text-emerald-400",
                  bg: isExpired ? "bg-red-500/10" : isExpiringSoon ? "bg-amber-500/10" : "bg-emerald-500/10",
                },
              ].map(({ label, value, icon: Icon, color, bg }) => (
                <div key={label} className="bg-slate-800 border border-white/5 rounded-2xl p-4 text-center">
                  <div className={`w-8 h-8 ${bg} rounded-xl mx-auto mb-2 flex items-center justify-center`}>
                    <Icon className={`w-4 h-4 ${color}`} />
                  </div>
                  <p className={`text-xl font-bold tabular-nums ${color}`}>{value}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{label}</p>
                </div>
              ))}
            </div>

            {/* Workout Plan */}
            {myPlan && (
              <div className="bg-slate-800 border border-white/5 rounded-2xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${primary}20` }}>
                    <Dumbbell className="w-3.5 h-3.5" style={{ color: primary }} />
                  </div>
                  <h3 className="text-sm font-semibold text-white">Active Workout Plan</h3>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium">{myPlan.name}</p>
                    {myPlan.description && <p className="text-xs text-slate-400 mt-0.5">{myPlan.description}</p>}
                  </div>
                  <div className="text-right flex-shrink-0 ml-4">
                    <span className="text-xs px-2.5 py-1 rounded-lg capitalize block" style={{ background: `${primary}20`, color: primary }}>{myPlan.level}</span>
                    <p className="text-xs text-slate-500 mt-1">{myPlan.durationWeeks}w</p>
                  </div>
                </div>
              </div>
            )}

            {/* Recent Attendance */}
            <div className="bg-slate-800 border border-white/5 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 bg-emerald-500/15 rounded-lg flex items-center justify-center">
                  <Activity className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <h3 className="text-sm font-semibold text-white">Recent Visits</h3>
                <span className="ml-auto text-xs text-slate-500">{myAttendance.length} total</span>
              </div>
              {myAttendance.length === 0 ? (
                <p className="text-slate-500 text-sm text-center py-4">No visits recorded yet</p>
              ) : (
                <div className="space-y-1.5">
                  {[...myAttendance].reverse().slice(0, 7).map(a => (
                    <div key={a.id} className="flex items-center gap-3 px-3 py-2 rounded-xl bg-slate-900/40">
                      <div className="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0" />
                      <p className="text-xs text-slate-300 flex-1">
                        {new Date(a.checkInAt).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                      </p>
                      <p className="text-xs text-slate-500">
                        {new Date(a.checkInAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Payment History */}
            <div className="bg-slate-800 border border-white/5 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 bg-blue-500/15 rounded-lg flex items-center justify-center">
                  <CreditCard className="w-3.5 h-3.5 text-blue-400" />
                </div>
                <h3 className="text-sm font-semibold text-white">Payment History</h3>
              </div>
              {myPayments.length === 0 ? (
                <p className="text-slate-500 text-sm text-center py-4">No payments recorded</p>
              ) : (
                <div className="space-y-1.5">
                  {[...myPayments].reverse().slice(0, 5).map(p => (
                    <div key={p.id} className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-900/40">
                      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                        p.status === "paid" ? "bg-emerald-400" :
                        p.status === "overdue" ? "bg-red-400" : "bg-amber-400"
                      }`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-white truncate">{p.description ?? "Membership payment"}</p>
                        <p className="text-xs text-slate-500">Due {formatDate(p.dueDate)}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-sm font-bold text-white">${Number(p.amount).toFixed(2)}</p>
                        <p className={`text-xs capitalize ${
                          p.status === "paid" ? "text-emerald-400" :
                          p.status === "overdue" ? "text-red-400" : "text-amber-400"
                        }`}>{p.status}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* QR Card Footer */}
            <div className="bg-slate-800/30 border border-white/5 rounded-2xl p-4 flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${primary}20` }}>
                <Shield className="w-4 h-4" style={{ color: primary }} />
              </div>
              <div className="flex-1">
                <p className="text-xs font-medium text-white">Your QR code is your gym pass</p>
                <p className="text-xs text-slate-500 mt-0.5">Show it at the scanner for instant check-in</p>
              </div>
              <button onClick={downloadQR}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-all flex-shrink-0"
                style={{ color: primary, borderColor: `${primary}40`, background: `${primary}10` }}>
                <Download className="w-3.5 h-3.5" /> Save
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
