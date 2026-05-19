import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Shield, LogOut, Building2, Key, Plus, Trash2, Ban, CheckCircle,
  Users, Activity, TrendingUp, Clock, Settings, ChevronRight,
  Edit3, X, Calendar, Hash, AlertCircle,
} from "lucide-react";
import { clearPaAuth, getPaUser } from "../../lib/auth.js";
import { api } from "../../lib/api.js";
import { formatDate } from "../../lib/utils.js";

interface Gym {
  id: number; name: string; slug: string; plan: string; status: string;
  memberJoinCode: string | null; memberLimit: number | null;
  subscriptionExpiry: string | null; createdAt: string;
  memberCount: number; activeMembers: number;
  latestSub: { plan: string; endDate: string; status: string } | null;
}

interface AccessCode {
  id: number; code: string; label: string | null;
  active: boolean; used: boolean; usedAt: string | null; createdAt: string;
}

interface PlatformStats {
  totalGyms: number; activeGyms: number; suspendedGyms: number;
  unusedCodes: number; totalMembers: number; activeMembers: number;
}

interface Subscription {
  id: number; gymId: number; gymName: string; plan: string;
  startDate: string; endDate: string; status: string; notes: string | null; createdAt: string;
}

const PLANS = ["starter", "basic", "pro", "enterprise"];
const SUB_DURATIONS = [
  { label: "1 Month", months: 1 },
  { label: "3 Months", months: 3 },
  { label: "6 Months", months: 6 },
  { label: "12 Months", months: 12 },
];

function addMonths(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toISOString().split("T")[0];
}

function StatCard({ label, value, sub, color }: { label: string; value: number | string; sub?: string; color: string }) {
  return (
    <div className="bg-slate-800 border border-white/8 rounded-2xl p-5">
      <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">{label}</p>
      <p className={`text-3xl font-bold mt-2 ${color}`}>{value}</p>
      {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
    </div>
  );
}

export default function PlatformAdminDashboard() {
  const qc = useQueryClient();
  const paUser = getPaUser();
  const [tab, setTab] = useState<"overview" | "gyms" | "codes" | "subscriptions">("overview");
  const [codeLabel, setCodeLabel] = useState("");
  const [editGym, setEditGym] = useState<Gym | null>(null);
  const [editForm, setEditForm] = useState({ plan: "", memberLimit: "", subscriptionExpiry: "", status: "" });
  const [subModal, setSubModal] = useState<Gym | null>(null);
  const [subForm, setSubForm] = useState({ plan: "pro", startDate: new Date().toISOString().split("T")[0], endDate: addMonths(1), notes: "" });

  const { data: stats } = useQuery<PlatformStats>({
    queryKey: ["pa-stats"],
    queryFn: () => api.get("/platform-admin/stats", true),
    refetchInterval: 60_000,
  });

  const { data: gyms = [], isLoading: gymsLoading } = useQuery<Gym[]>({
    queryKey: ["pa-gyms"],
    queryFn: () => api.get("/platform-admin/gyms", true),
  });

  const { data: codes = [], isLoading: codesLoading } = useQuery<AccessCode[]>({
    queryKey: ["pa-codes"],
    queryFn: () => api.get("/platform-admin/access-codes", true),
  });

  const { data: subscriptions = [] } = useQuery<Subscription[]>({
    queryKey: ["pa-subscriptions"],
    queryFn: () => api.get("/platform-admin/subscriptions", true),
  });

  const toggleGymMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      api.patch(`/platform-admin/gyms/${id}`, { status }, true),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["pa-gyms"] }),
  });

  const updateGymMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: typeof editForm }) =>
      api.patch(`/platform-admin/gyms/${id}`, {
        plan: data.plan,
        memberLimit: data.memberLimit || null,
        subscriptionExpiry: data.subscriptionExpiry || null,
        status: data.status,
      }, true),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["pa-gyms"] }); setEditGym(null); },
  });

  const createCodeMutation = useMutation({
    mutationFn: () => api.post("/platform-admin/access-codes", { label: codeLabel || null }, true),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["pa-codes"] }); setCodeLabel(""); },
  });

  const deleteCodeMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/platform-admin/access-codes/${id}`, true),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["pa-codes"] }),
  });

  const createSubMutation = useMutation({
    mutationFn: (gymId: number) =>
      api.post("/platform-admin/subscriptions", { gymId, ...subForm }, true),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pa-gyms"] });
      qc.invalidateQueries({ queryKey: ["pa-subscriptions"] });
      setSubModal(null);
    },
  });

  function handleLogout() { clearPaAuth(); window.location.href = "/platform-admin"; }
  function openEdit(g: Gym) {
    setEditForm({ plan: g.plan, memberLimit: g.memberLimit?.toString() ?? "", subscriptionExpiry: g.subscriptionExpiry ?? "", status: g.status });
    setEditGym(g);
  }

  const tabs = [
    { key: "overview" as const, label: "Overview", icon: Activity },
    { key: "gyms" as const, label: "Gyms", icon: Building2 },
    { key: "codes" as const, label: "Access Codes", icon: Key },
    { key: "subscriptions" as const, label: "Subscriptions", icon: Calendar },
  ];

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur border-b border-white/5 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-violet-600 rounded-lg flex items-center justify-center shadow-lg shadow-violet-500/30">
            <Shield className="text-white w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-white text-sm">Platform Admin</span>
            {paUser && <span className="text-slate-500 text-xs ml-2">{paUser.email}</span>}
          </div>
        </div>
        <button onClick={handleLogout} className="flex items-center gap-1.5 text-slate-400 hover:text-red-400 text-sm transition-colors px-3 py-1.5 hover:bg-red-500/10 rounded-lg">
          <LogOut className="w-4 h-4" /> Sign out
        </button>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Stat cards */}
        {stats && (
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            <StatCard label="Total Gyms" value={stats.totalGyms} color="text-white" />
            <StatCard label="Active" value={stats.activeGyms} sub="gyms" color="text-emerald-400" />
            <StatCard label="Suspended" value={stats.suspendedGyms} sub="gyms" color="text-red-400" />
            <StatCard label="Total Members" value={stats.totalMembers} color="text-blue-400" />
            <StatCard label="Active Members" value={stats.activeMembers} color="text-emerald-400" />
            <StatCard label="Unused Codes" value={stats.unusedCodes} color="text-violet-400" />
          </div>
        )}

        {/* Tab nav */}
        <div className="flex gap-1 bg-slate-900 border border-white/5 rounded-2xl p-1.5 w-fit">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setTab(key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                tab === key ? "bg-violet-600 text-white shadow-lg shadow-violet-500/25" : "text-slate-400 hover:text-white hover:bg-white/5"
              }`}>
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {tab === "overview" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Recent Gyms */}
              <div className="bg-slate-900 border border-white/5 rounded-2xl p-5">
                <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-violet-400" /> Recent Gyms
                </h3>
                <div className="space-y-3">
                  {gyms.slice(0, 6).map(g => (
                    <div key={g.id} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                      <div>
                        <p className="text-sm font-medium text-white">{g.name}</p>
                        <p className="text-xs text-slate-500">{g.activeMembers} active · {g.plan}</p>
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${g.status === "active" ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400"}`}>
                        {g.status}
                      </span>
                    </div>
                  ))}
                  {gyms.length === 0 && <p className="text-slate-600 text-sm text-center py-4">No gyms yet</p>}
                </div>
              </div>

              {/* Access Code Stats */}
              <div className="bg-slate-900 border border-white/5 rounded-2xl p-5">
                <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                  <Key className="w-4 h-4 text-violet-400" /> Access Codes Overview
                </h3>
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: "Total", value: codes.length, color: "text-white" },
                      { label: "Available", value: codes.filter(c => !c.used && c.active).length, color: "text-emerald-400" },
                      { label: "Used", value: codes.filter(c => c.used).length, color: "text-slate-400" },
                    ].map(({ label, value, color }) => (
                      <div key={label} className="bg-slate-800 rounded-xl p-3 text-center border border-white/5">
                        <p className={`text-2xl font-bold ${color}`}>{value}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{label}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 space-y-2">
                    {codes.slice(0, 5).map(c => (
                      <div key={c.id} className="flex items-center justify-between text-xs border-b border-white/5 pb-2 last:border-0">
                        <span className="font-mono font-bold text-white">{c.code}</span>
                        <span className={`px-2 py-0.5 rounded-full ${c.used ? "bg-slate-700 text-slate-400" : "bg-emerald-500/15 text-emerald-400"}`}>
                          {c.used ? "Used" : "Available"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* GYMS TAB */}
        {tab === "gyms" && (
          <div className="bg-slate-900 border border-white/5 rounded-2xl overflow-hidden">
            {gymsLoading ? (
              <div className="flex items-center justify-center py-16">
                <div className="animate-spin rounded-full h-6 w-6 border-2 border-violet-500 border-t-transparent" />
              </div>
            ) : gyms.length === 0 ? (
              <div className="py-16 text-center text-slate-500">No gyms registered yet</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/5 text-slate-500 text-xs uppercase tracking-wider">
                      <th className="px-5 py-3 text-left font-medium">Gym</th>
                      <th className="px-4 py-3 text-left font-medium hidden lg:table-cell">Plan</th>
                      <th className="px-4 py-3 text-left font-medium">Members</th>
                      <th className="px-4 py-3 text-left font-medium hidden md:table-cell">Join Code</th>
                      <th className="px-4 py-3 text-left font-medium hidden xl:table-cell">Sub Expiry</th>
                      <th className="px-4 py-3 text-left font-medium">Status</th>
                      <th className="px-4 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {gyms.map(g => {
                      const limitHit = g.memberLimit !== null && g.memberCount >= g.memberLimit;
                      return (
                        <tr key={g.id} className="border-b border-white/5 last:border-0 hover:bg-white/2 transition-colors">
                          <td className="px-5 py-4">
                            <p className="text-white font-medium">{g.name}</p>
                            <p className="text-xs text-slate-500">{g.slug}</p>
                          </td>
                          <td className="px-4 py-4 hidden lg:table-cell">
                            <span className="text-xs bg-violet-500/15 text-violet-400 px-2 py-0.5 rounded-md capitalize">{g.plan}</span>
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-1.5">
                              <span className="text-white font-medium">{g.memberCount}</span>
                              {g.memberLimit !== null && (
                                <>
                                  <span className="text-slate-600">/</span>
                                  <span className={`text-xs ${limitHit ? "text-red-400" : "text-slate-400"}`}>{g.memberLimit}</span>
                                  {limitHit && <AlertCircle className="w-3 h-3 text-red-400" />}
                                </>
                              )}
                            </div>
                            {g.memberLimit !== null && (
                              <div className="mt-1 h-1 bg-slate-800 rounded-full w-16">
                                <div className={`h-full rounded-full transition-all ${limitHit ? "bg-red-500" : "bg-violet-500"}`}
                                  style={{ width: `${Math.min((g.memberCount / g.memberLimit) * 100, 100)}%` }} />
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-4 hidden md:table-cell">
                            <span className="font-mono text-xs text-slate-400">{g.memberJoinCode ?? "—"}</span>
                          </td>
                          <td className="px-4 py-4 hidden xl:table-cell">
                            {g.subscriptionExpiry ? (
                              <span className="text-xs text-slate-300">{formatDate(g.subscriptionExpiry)}</span>
                            ) : (
                              <span className="text-xs text-slate-600">Not set</span>
                            )}
                          </td>
                          <td className="px-4 py-4">
                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${
                              g.status === "active" ? "text-emerald-400 bg-emerald-500/10" : "text-red-400 bg-red-500/10"
                            }`}>{g.status}</span>
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex items-center justify-end gap-1">
                              <button onClick={() => openEdit(g)} title="Edit gym"
                                className="p-1.5 text-slate-500 hover:text-violet-400 hover:bg-violet-500/10 rounded-lg transition-all">
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button onClick={() => { setSubModal(g); setSubForm(f => ({ ...f, startDate: new Date().toISOString().split("T")[0], endDate: addMonths(1) })); }}
                                title="Grant subscription" className="p-1.5 text-slate-500 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition-all">
                                <Calendar className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => toggleGymMutation.mutate({ id: g.id, status: g.status === "active" ? "suspended" : "active" })}
                                disabled={toggleGymMutation.isPending}
                                title={g.status === "active" ? "Suspend" : "Activate"}
                                className={`p-1.5 rounded-lg transition-all ${g.status === "active" ? "text-slate-500 hover:text-red-400 hover:bg-red-500/10" : "text-slate-500 hover:text-emerald-400 hover:bg-emerald-500/10"}`}>
                                {g.status === "active" ? <Ban className="w-3.5 h-3.5" /> : <CheckCircle className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ACCESS CODES TAB */}
        {tab === "codes" && (
          <div className="space-y-4">
            <div className="flex gap-3">
              <input value={codeLabel} onChange={e => setCodeLabel(e.target.value)} placeholder="Label (optional, e.g. Gym Owner Name)"
                className="flex-1 bg-slate-900 border border-white/8 rounded-xl px-4 py-2.5 text-white text-sm placeholder-slate-600 focus:outline-none focus:border-violet-500/50" />
              <button onClick={() => createCodeMutation.mutate()} disabled={createCodeMutation.isPending}
                className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-lg shadow-violet-500/20">
                <Plus className="w-4 h-4" /> Generate Code
              </button>
            </div>
            <div className="bg-slate-900 border border-white/5 rounded-2xl overflow-hidden">
              {codesLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-violet-500 border-t-transparent" />
                </div>
              ) : codes.length === 0 ? (
                <div className="py-12 text-center text-slate-500">No access codes yet</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/5 text-slate-500 text-xs uppercase tracking-wider">
                        <th className="px-5 py-3 text-left font-medium">Code</th>
                        <th className="px-4 py-3 text-left font-medium hidden sm:table-cell">Label</th>
                        <th className="px-4 py-3 text-left font-medium">Status</th>
                        <th className="px-4 py-3 text-left font-medium hidden md:table-cell">Created</th>
                        <th className="px-4 py-3 text-right w-16">Del</th>
                      </tr>
                    </thead>
                    <tbody>
                      {codes.map(c => (
                        <tr key={c.id} className="border-b border-white/5 last:border-0 hover:bg-white/2">
                          <td className="px-5 py-3">
                            <span className="font-mono font-bold text-white text-base tracking-widest">{c.code}</span>
                          </td>
                          <td className="px-4 py-3 text-slate-400 hidden sm:table-cell">{c.label ?? "—"}</td>
                          <td className="px-4 py-3">
                            {c.used ? (
                              <span className="text-xs bg-slate-700 text-slate-400 px-2 py-0.5 rounded-full">Used</span>
                            ) : c.active ? (
                              <span className="text-xs bg-emerald-500/15 text-emerald-400 px-2 py-0.5 rounded-full">Available</span>
                            ) : (
                              <span className="text-xs bg-slate-700 text-slate-500 px-2 py-0.5 rounded-full">Inactive</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-500 text-xs hidden md:table-cell">{formatDate(c.createdAt)}</td>
                          <td className="px-4 py-3 text-right">
                            {!c.used && (
                              <button onClick={() => deleteCodeMutation.mutate(c.id)} disabled={deleteCodeMutation.isPending}
                                className="text-slate-500 hover:text-red-400 transition-colors p-1">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SUBSCRIPTIONS TAB */}
        {tab === "subscriptions" && (
          <div className="bg-slate-900 border border-white/5 rounded-2xl overflow-hidden">
            {subscriptions.length === 0 ? (
              <div className="py-16 text-center">
                <Calendar className="w-8 h-8 text-slate-700 mx-auto mb-3" />
                <p className="text-slate-500 text-sm">No subscriptions yet</p>
                <p className="text-slate-600 text-xs mt-1">Grant subscriptions to gyms via the Gyms tab</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/5 text-slate-500 text-xs uppercase tracking-wider">
                      <th className="px-5 py-3 text-left font-medium">Gym</th>
                      <th className="px-4 py-3 text-left font-medium">Plan</th>
                      <th className="px-4 py-3 text-left font-medium">Start</th>
                      <th className="px-4 py-3 text-left font-medium">End</th>
                      <th className="px-4 py-3 text-left font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subscriptions.map(s => {
                      const expired = new Date(s.endDate) < new Date();
                      return (
                        <tr key={s.id} className="border-b border-white/5 last:border-0 hover:bg-white/2">
                          <td className="px-5 py-3 font-medium text-white">{s.gymName}</td>
                          <td className="px-4 py-3"><span className="text-xs bg-violet-500/15 text-violet-400 px-2 py-0.5 rounded-md capitalize">{s.plan}</span></td>
                          <td className="px-4 py-3 text-slate-400 text-xs">{formatDate(s.startDate)}</td>
                          <td className="px-4 py-3 text-xs"><span className={expired ? "text-red-400" : "text-slate-300"}>{formatDate(s.endDate)}</span></td>
                          <td className="px-4 py-3">
                            <span className={`text-xs px-2 py-0.5 rounded-full ${expired ? "bg-red-500/15 text-red-400" : "bg-emerald-500/15 text-emerald-400"}`}>
                              {expired ? "Expired" : "Active"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Edit Gym Modal */}
      {editGym && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-white/5">
              <h3 className="font-bold text-white">Edit — {editGym.name}</h3>
              <button onClick={() => setEditGym(null)} className="text-slate-500 hover:text-white p-1 rounded-lg"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Plan</label>
                <select value={editForm.plan} onChange={e => setEditForm(f => ({ ...f, plan: e.target.value }))}
                  className="w-full bg-slate-800 border border-white/8 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-violet-500/50">
                  {PLANS.map(p => <option key={p} value={p} className="capitalize">{p}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Member Limit <span className="normal-case text-slate-600">(leave empty for unlimited)</span></label>
                <input type="number" value={editForm.memberLimit} onChange={e => setEditForm(f => ({ ...f, memberLimit: e.target.value }))} placeholder="e.g. 100"
                  className="w-full bg-slate-800 border border-white/8 rounded-xl px-3.5 py-2.5 text-white text-sm placeholder-slate-600 focus:outline-none focus:border-violet-500/50" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Subscription Expiry</label>
                <input type="date" value={editForm.subscriptionExpiry} onChange={e => setEditForm(f => ({ ...f, subscriptionExpiry: e.target.value }))}
                  className="w-full bg-slate-800 border border-white/8 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-violet-500/50" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Status</label>
                <select value={editForm.status} onChange={e => setEditForm(f => ({ ...f, status: e.target.value }))}
                  className="w-full bg-slate-800 border border-white/8 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-violet-500/50">
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setEditGym(null)} className="flex-1 bg-white/5 hover:bg-white/10 text-white rounded-xl py-2.5 text-sm transition-all">Cancel</button>
                <button onClick={() => updateGymMutation.mutate({ id: editGym.id, data: editForm })} disabled={updateGymMutation.isPending}
                  className="flex-1 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white rounded-xl py-2.5 text-sm font-semibold transition-all">
                  {updateGymMutation.isPending ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Grant Subscription Modal */}
      {subModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-white/5">
              <h3 className="font-bold text-white">Grant Subscription — {subModal.name}</h3>
              <button onClick={() => setSubModal(null)} className="text-slate-500 hover:text-white p-1 rounded-lg"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Plan</label>
                <select value={subForm.plan} onChange={e => setSubForm(f => ({ ...f, plan: e.target.value }))}
                  className="w-full bg-slate-800 border border-white/8 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-violet-500/50">
                  {PLANS.map(p => <option key={p} value={p} className="capitalize">{p}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Quick Duration</label>
                <div className="flex gap-2 flex-wrap">
                  {SUB_DURATIONS.map(({ label, months }) => (
                    <button key={months} type="button"
                      onClick={() => setSubForm(f => ({ ...f, startDate: new Date().toISOString().split("T")[0], endDate: addMonths(months) }))}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-violet-600 border border-white/8 hover:border-violet-500 rounded-lg text-xs font-medium text-slate-300 hover:text-white transition-all">
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Start Date</label>
                  <input type="date" value={subForm.startDate} onChange={e => setSubForm(f => ({ ...f, startDate: e.target.value }))}
                    className="w-full bg-slate-800 border border-white/8 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-violet-500/50" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">End Date</label>
                  <input type="date" value={subForm.endDate} onChange={e => setSubForm(f => ({ ...f, endDate: e.target.value }))}
                    className="w-full bg-slate-800 border border-white/8 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-violet-500/50" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Notes</label>
                <input type="text" value={subForm.notes} onChange={e => setSubForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional notes"
                  className="w-full bg-slate-800 border border-white/8 rounded-xl px-3.5 py-2.5 text-white text-sm placeholder-slate-600 focus:outline-none focus:border-violet-500/50" />
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setSubModal(null)} className="flex-1 bg-white/5 hover:bg-white/10 text-white rounded-xl py-2.5 text-sm transition-all">Cancel</button>
                <button onClick={() => createSubMutation.mutate(subModal.id)} disabled={createSubMutation.isPending}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl py-2.5 text-sm font-semibold transition-all">
                  {createSubMutation.isPending ? "Granting..." : "Grant Subscription"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
