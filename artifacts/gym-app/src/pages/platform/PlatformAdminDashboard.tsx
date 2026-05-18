import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Shield, LogOut, Building2, Key, Plus, Trash2, Ban, CheckCircle, RefreshCw } from "lucide-react";
import { clearPaAuth, getPaUser } from "../../lib/auth.js";
import { api } from "../../lib/api.js";
import { formatDate } from "../../lib/utils.js";

interface Gym {
  id: number;
  name: string;
  slug: string;
  plan: string;
  status: string;
  memberJoinCode: string | null;
  createdAt: string;
  memberCount?: number;
}

interface AccessCode {
  id: number;
  code: string;
  label: string | null;
  active: boolean;
  used: boolean;
  usedAt: string | null;
  createdAt: string;
}

interface PlatformStats {
  totalGyms: number;
  activeGyms: number;
  suspendedGyms: number;
  unusedCodes: number;
}

export default function PlatformAdminDashboard() {
  const qc = useQueryClient();
  const paUser = getPaUser();
  const [tab, setTab] = useState<"gyms" | "codes">("gyms");
  const [codeLabel, setCodeLabel] = useState("");

  const { data: stats } = useQuery<PlatformStats>({
    queryKey: ["pa-stats"],
    queryFn: () => api.get("/platform-admin/stats", true),
  });

  const { data: gyms = [], isLoading: gymsLoading } = useQuery<Gym[]>({
    queryKey: ["pa-gyms"],
    queryFn: () => api.get("/platform-admin/gyms", true),
  });

  const { data: codes = [], isLoading: codesLoading } = useQuery<AccessCode[]>({
    queryKey: ["pa-codes"],
    queryFn: () => api.get("/platform-admin/access-codes", true),
  });

  const toggleGymMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      api.patch(`/platform-admin/gyms/${id}`, { status }, true),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["pa-gyms"] }),
  });

  const createCodeMutation = useMutation({
    mutationFn: () => api.post("/platform-admin/access-codes", { label: codeLabel || null }, true),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["pa-codes"] }); setCodeLabel(""); },
  });

  const deleteCodeMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/platform-admin/access-codes/${id}`, true),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["pa-codes"] }),
  });

  function handleLogout() {
    clearPaAuth();
    window.location.href = "/platform-admin";
  }

  return (
    <div className="min-h-screen bg-slate-900">
      <header className="bg-slate-800 border-b border-slate-700 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="text-purple-400 w-5 h-5" />
          <span className="font-bold text-white">Platform Admin</span>
          {paUser && <span className="text-slate-400 text-sm ml-2">— {paUser.email}</span>}
        </div>
        <button onClick={handleLogout} className="flex items-center gap-1.5 text-slate-400 hover:text-white text-sm transition-colors">
          <LogOut className="w-4 h-4" /> Sign out
        </button>
      </header>

      <main className="max-w-6xl mx-auto p-6 space-y-6">
        {stats && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Total Gyms", value: stats.totalGyms, color: "text-blue-400" },
              { label: "Active Gyms", value: stats.activeGyms, color: "text-green-400" },
              { label: "Suspended", value: stats.suspendedGyms, color: "text-red-400" },
              { label: "Unused Codes", value: stats.unusedCodes, color: "text-yellow-400" },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-slate-800 rounded-xl p-4 border border-slate-700">
                <p className="text-xs text-slate-400">{label}</p>
                <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-1 bg-slate-800 rounded-lg p-1 border border-slate-700 w-fit">
          <button onClick={() => setTab("gyms")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-medium transition-colors ${tab === "gyms" ? "bg-purple-600 text-white" : "text-slate-400 hover:text-white"}`}>
            <Building2 className="w-4 h-4" /> Gyms
          </button>
          <button onClick={() => setTab("codes")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-medium transition-colors ${tab === "codes" ? "bg-purple-600 text-white" : "text-slate-400 hover:text-white"}`}>
            <Key className="w-4 h-4" /> Access Codes
          </button>
        </div>

        {tab === "gyms" && (
          <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
            {gymsLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-6 w-6 border-2 border-purple-500 border-t-transparent" />
              </div>
            ) : gyms.length === 0 ? (
              <div className="py-12 text-center text-slate-500">No gyms registered yet</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700 text-slate-400 text-left">
                      <th className="px-4 py-3 font-medium">Gym</th>
                      <th className="px-4 py-3 font-medium hidden sm:table-cell">Plan</th>
                      <th className="px-4 py-3 font-medium hidden md:table-cell">Join Code</th>
                      <th className="px-4 py-3 font-medium hidden md:table-cell">Created</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium w-24">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {gyms.map(g => (
                      <tr key={g.id} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                        <td className="px-4 py-3">
                          <p className="text-white font-medium">{g.name}</p>
                          <p className="text-xs text-slate-500">{g.slug}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-400 capitalize hidden sm:table-cell">{g.plan}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-400 hidden md:table-cell">{g.memberJoinCode ?? "—"}</td>
                        <td className="px-4 py-3 text-slate-500 hidden md:table-cell">{formatDate(g.createdAt)}</td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-medium capitalize px-2 py-0.5 rounded-full ${g.status === "active" ? "text-green-400 bg-green-500/10" : "text-red-400 bg-red-500/10"}`}>
                            {g.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => toggleGymMutation.mutate({ id: g.id, status: g.status === "active" ? "suspended" : "active" })}
                            disabled={toggleGymMutation.isPending}
                            title={g.status === "active" ? "Suspend" : "Activate"}
                            className={`transition-colors ${g.status === "active" ? "text-slate-400 hover:text-red-400" : "text-slate-400 hover:text-green-400"}`}>
                            {g.status === "active" ? <Ban className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === "codes" && (
          <div className="space-y-4">
            <div className="flex gap-3">
              <input
                value={codeLabel} onChange={e => setCodeLabel(e.target.value)}
                placeholder="Label (optional)"
                className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-purple-500"
              />
              <button
                onClick={() => createCodeMutation.mutate()}
                disabled={createCodeMutation.isPending}
                className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                <Plus className="w-4 h-4" /> Generate Code
              </button>
            </div>

            <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
              {codesLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-6 w-6 border-2 border-purple-500 border-t-transparent" />
                </div>
              ) : codes.length === 0 ? (
                <div className="py-12 text-center text-slate-500">No access codes yet</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-700 text-slate-400 text-left">
                        <th className="px-4 py-3 font-medium">Code</th>
                        <th className="px-4 py-3 font-medium hidden sm:table-cell">Label</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium hidden md:table-cell">Created</th>
                        <th className="px-4 py-3 font-medium w-16">Del</th>
                      </tr>
                    </thead>
                    <tbody>
                      {codes.map(c => (
                        <tr key={c.id} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                          <td className="px-4 py-3 font-mono font-bold text-white">{c.code}</td>
                          <td className="px-4 py-3 text-slate-400 hidden sm:table-cell">{c.label ?? "—"}</td>
                          <td className="px-4 py-3">
                            {c.used ? (
                              <span className="text-xs text-slate-500 bg-slate-700 px-2 py-0.5 rounded-full">Used</span>
                            ) : c.active ? (
                              <span className="text-xs text-green-400 bg-green-500/10 px-2 py-0.5 rounded-full">Available</span>
                            ) : (
                              <span className="text-xs text-slate-500 bg-slate-700 px-2 py-0.5 rounded-full">Inactive</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-500 hidden md:table-cell">{formatDate(c.createdAt)}</td>
                          <td className="px-4 py-3">
                            {!c.used && (
                              <button onClick={() => deleteCodeMutation.mutate(c.id)} disabled={deleteCodeMutation.isPending}
                                className="text-slate-400 hover:text-red-400 transition-colors">
                                <Trash2 className="w-4 h-4" />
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
      </main>
    </div>
  );
}
