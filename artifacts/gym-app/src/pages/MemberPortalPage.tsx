import { useQuery } from "@tanstack/react-query";
import { useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";
import {
  QrCode, Download, Calendar, Clock, CreditCard, Dumbbell,
  Activity, CheckCircle, AlertCircle, LogOut, User, Shield,
} from "lucide-react";
import { getUser, clearAuth } from "../lib/auth.js";
import { api } from "../lib/api.js";
import { formatDate, daysUntil } from "../lib/utils.js";
import { useLocation } from "wouter";

interface Member {
  id: number; name: string; email: string; phone: string;
  membershipType: string; membershipExpiry: string; status: string;
  joinedAt: string; qrToken: string | null; notes: string | null;
  workoutPlanId: number | null;
}
interface Attendance {
  id: number; memberId: number; memberName: string; checkInAt: string;
}
interface Payment {
  id: number; memberId: number; memberName: string; amount: number;
  status: string; description: string | null; dueDate: string; paidAt: string | null;
}
interface WorkoutPlan {
  id: number; name: string; description: string | null; level: string; durationWeeks: number;
}

function StatusBadge({ status }: { status: string }) {
  const cfg: Record<string, string> = {
    active: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    expired: "bg-red-500/20 text-red-400 border-red-500/30",
    suspended: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border capitalize ${cfg[status] ?? cfg.expired}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${status === "active" ? "bg-emerald-400" : status === "suspended" ? "bg-amber-400" : "bg-red-400"}`} />
      {status}
    </span>
  );
}

export default function MemberPortalPage() {
  const [, navigate] = useLocation();
  const user = getUser();
  const qrRef = useRef<HTMLDivElement>(null);

  const { data: members = [], isLoading: membersLoading } = useQuery<Member[]>({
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

  const member = members.find(m => m.email === user?.email);
  const myAttendance = attendance.filter(a => a.memberId === member?.id);
  const myPayments = payments.filter(p => p.memberId === member?.id);
  const myPlan = workoutPlans.find(w => w.id === member?.workoutPlanId);

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const visitsThisMonth = myAttendance.filter(a => new Date(a.checkInAt) >= monthStart).length;
  const expiryDays = member ? daysUntil(member.membershipExpiry) : 0;

  function downloadQR() {
    const canvas = qrRef.current?.querySelector("canvas") as HTMLCanvasElement | null;
    if (!canvas || !member) return;
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `${member.name.replace(/\s+/g, "_")}_MemberQR.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function handleLogout() {
    clearAuth();
    navigate("/login");
  }

  if (membersLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-violet-500 border-t-transparent" />
      </div>
    );
  }

  const qrValue = member?.qrToken ?? (member ? `MEMBER-${member.id}` : "");

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      {/* Header */}
      <div className="border-b border-white/5 bg-slate-900/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-violet-600 rounded-lg flex items-center justify-center">
              <Dumbbell className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-white text-sm">Member Portal</span>
          </div>
          <button onClick={handleLogout} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-white/5">
            <LogOut className="w-3.5 h-3.5" /> Sign out
          </button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">
        {!member ? (
          <div className="bg-amber-500/10 border border-amber-500/25 rounded-2xl p-6 text-center">
            <AlertCircle className="w-8 h-8 text-amber-400 mx-auto mb-3" />
            <p className="text-white font-medium">Member record not found</p>
            <p className="text-slate-400 text-sm mt-1">Your member profile may not be set up yet. Contact your gym.</p>
          </div>
        ) : (
          <>
            {/* Profile + QR Card */}
            <div className="bg-gradient-to-br from-violet-600/20 to-slate-800 border border-violet-500/20 rounded-3xl p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-12 h-12 bg-violet-600 rounded-2xl flex items-center justify-center font-bold text-lg shadow-lg">
                      {member.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)}
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-white">{member.name}</h2>
                      <p className="text-xs text-slate-400">{member.email}</p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={member.status} />
                      <span className="text-xs capitalize bg-slate-700/60 text-slate-300 px-2.5 py-1 rounded-full border border-white/8">
                        {member.membershipType}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <Calendar className="w-3.5 h-3.5" />
                      Expires {formatDate(member.membershipExpiry)}
                      {expiryDays <= 7 && expiryDays >= 0 && (
                        <span className="text-amber-400 font-medium">— {expiryDays}d left!</span>
                      )}
                      {expiryDays < 0 && (
                        <span className="text-red-400 font-medium">— Expired</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <User className="w-3.5 h-3.5" />
                      Member since {formatDate(member.joinedAt)}
                    </div>
                  </div>
                </div>

                {/* QR Code */}
                <div className="flex flex-col items-center gap-2 flex-shrink-0" ref={qrRef}>
                  <div className="bg-white p-2.5 rounded-2xl shadow-lg">
                    <QRCodeCanvas
                      value={qrValue}
                      size={96}
                      level="M"
                      includeMargin={false}
                    />
                  </div>
                  <button onClick={downloadQR}
                    className="flex items-center gap-1 text-xs bg-violet-600/20 hover:bg-violet-600/30 text-violet-400 px-3 py-1.5 rounded-lg transition-all border border-violet-500/20">
                    <Download className="w-3 h-3" /> Download
                  </button>
                </div>
              </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-slate-800/60 border border-white/5 rounded-2xl p-4 text-center">
                <p className="text-2xl font-bold text-white">{visitsThisMonth}</p>
                <p className="text-xs text-slate-500 mt-0.5">Visits this month</p>
              </div>
              <div className="bg-slate-800/60 border border-white/5 rounded-2xl p-4 text-center">
                <p className="text-2xl font-bold text-white">{myAttendance.length}</p>
                <p className="text-xs text-slate-500 mt-0.5">Total visits</p>
              </div>
              <div className="bg-slate-800/60 border border-white/5 rounded-2xl p-4 text-center">
                <p className={`text-2xl font-bold ${expiryDays < 0 ? "text-red-400" : expiryDays <= 7 ? "text-amber-400" : "text-emerald-400"}`}>
                  {expiryDays < 0 ? "0" : expiryDays}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">Days left</p>
              </div>
            </div>

            {/* Membership Expiry Alert */}
            {expiryDays <= 7 && (
              <div className={`rounded-2xl p-4 border flex items-center gap-3 ${expiryDays < 0 ? "bg-red-500/10 border-red-500/25" : "bg-amber-500/10 border-amber-500/25"}`}>
                <AlertCircle className={`w-5 h-5 flex-shrink-0 ${expiryDays < 0 ? "text-red-400" : "text-amber-400"}`} />
                <div>
                  <p className={`text-sm font-semibold ${expiryDays < 0 ? "text-red-400" : "text-amber-400"}`}>
                    {expiryDays < 0 ? "Membership Expired" : `Membership expires in ${expiryDays} day${expiryDays === 1 ? "" : "s"}`}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">Contact the gym to renew your membership.</p>
                </div>
              </div>
            )}

            {/* Workout Plan */}
            {myPlan && (
              <div className="bg-slate-800/60 border border-white/5 rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-7 h-7 bg-orange-500/15 rounded-lg flex items-center justify-center">
                    <Dumbbell className="w-3.5 h-3.5 text-orange-400" />
                  </div>
                  <h3 className="text-sm font-semibold text-white">Active Workout Plan</h3>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium">{myPlan.name}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{myPlan.description ?? ""}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs bg-orange-500/15 text-orange-400 px-2.5 py-1 rounded-lg capitalize">{myPlan.level}</span>
                    <p className="text-xs text-slate-500 mt-1">{myPlan.durationWeeks}w program</p>
                  </div>
                </div>
              </div>
            )}

            {/* Recent Attendance */}
            <div className="bg-slate-800/60 border border-white/5 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 bg-emerald-500/15 rounded-lg flex items-center justify-center">
                  <Activity className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <h3 className="text-sm font-semibold text-white">Recent Visits</h3>
                <span className="ml-auto text-xs text-slate-500">{myAttendance.length} total</span>
              </div>
              {myAttendance.length === 0 ? (
                <p className="text-slate-500 text-sm text-center py-4">No visits recorded yet</p>
              ) : (
                <div className="space-y-2">
                  {[...myAttendance].reverse().slice(0, 8).map(a => (
                    <div key={a.id} className="flex items-center gap-3 px-3 py-2 bg-slate-900/60 rounded-xl">
                      <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-xs text-slate-300">
                          {new Date(a.checkInAt).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                        </p>
                      </div>
                      <p className="text-xs text-slate-500">
                        {new Date(a.checkInAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Payment History */}
            <div className="bg-slate-800/60 border border-white/5 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 bg-blue-500/15 rounded-lg flex items-center justify-center">
                  <CreditCard className="w-3.5 h-3.5 text-blue-400" />
                </div>
                <h3 className="text-sm font-semibold text-white">Payment History</h3>
              </div>
              {myPayments.length === 0 ? (
                <p className="text-slate-500 text-sm text-center py-4">No payments recorded</p>
              ) : (
                <div className="space-y-2">
                  {[...myPayments].reverse().slice(0, 6).map(p => (
                    <div key={p.id} className="flex items-center gap-3 px-3 py-2.5 bg-slate-900/60 rounded-xl">
                      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${p.status === "paid" ? "bg-emerald-400" : p.status === "overdue" ? "bg-red-400" : "bg-amber-400"}`} />
                      <div className="flex-1">
                        <p className="text-xs text-white">{p.description ?? "Membership payment"}</p>
                        <p className="text-xs text-slate-500">Due {formatDate(p.dueDate)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-white">${Number(p.amount).toFixed(2)}</p>
                        <p className={`text-xs capitalize ${p.status === "paid" ? "text-emerald-400" : p.status === "overdue" ? "text-red-400" : "text-amber-400"}`}>{p.status}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* QR Card Info */}
            <div className="bg-slate-800/40 border border-white/5 rounded-2xl p-4 flex items-center gap-3">
              <div className="w-8 h-8 bg-violet-500/15 rounded-lg flex items-center justify-center flex-shrink-0">
                <Shield className="w-4 h-4 text-violet-400" />
              </div>
              <div>
                <p className="text-xs font-medium text-white">Your QR code is your gym pass</p>
                <p className="text-xs text-slate-500 mt-0.5">Show it to staff or the QR scanner for quick check-in</p>
              </div>
              <button onClick={downloadQR}
                className="ml-auto flex items-center gap-1.5 text-xs bg-violet-600/20 hover:bg-violet-600/30 text-violet-400 px-3 py-1.5 rounded-lg transition-all border border-violet-500/20 flex-shrink-0">
                <QrCode className="w-3.5 h-3.5" /> Save QR
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
