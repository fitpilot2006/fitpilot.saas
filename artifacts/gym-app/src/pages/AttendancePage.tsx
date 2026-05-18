import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, X, UserCheck } from "lucide-react";
import { api } from "../lib/api.js";
import { formatDateTime } from "../lib/utils.js";

interface Attendance {
  id: number;
  memberId: number;
  memberName: string;
  checkInAt: string;
  checkOutAt: string | null;
  notes: string | null;
}

interface Member {
  id: number;
  name: string;
  status: string;
}

export default function AttendancePage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [memberId, setMemberId] = useState("");
  const [notes, setNotes] = useState("");

  const { data: records = [], isLoading } = useQuery<Attendance[]>({
    queryKey: ["attendance"],
    queryFn: () => api.get("/attendance"),
  });

  const { data: todayRecords = [] } = useQuery<Attendance[]>({
    queryKey: ["attendance-today"],
    queryFn: () => api.get("/attendance/today"),
    refetchInterval: 30_000,
  });

  const { data: members = [] } = useQuery<Member[]>({
    queryKey: ["members-all"],
    queryFn: () => api.get("/members"),
  });

  const checkInMutation = useMutation({
    mutationFn: () => api.post("/attendance", { memberId: Number(memberId), notes: notes || null }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance"] });
      qc.invalidateQueries({ queryKey: ["attendance-today"] });
      setShowModal(false);
      setMemberId("");
      setNotes("");
    },
  });

  const filtered = records.filter(r =>
    !search || r.memberName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Attendance</h1>
          <p className="text-slate-400 text-sm mt-1">
            <span className="text-orange-400 font-medium">{todayRecords.length}</span> check-ins today
          </p>
        </div>
        <button onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
          <Plus className="w-4 h-4" /> Check In
        </button>
      </div>

      {todayRecords.length > 0 && (
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
          <h2 className="text-sm font-medium text-slate-400 mb-3">Today's Check-ins</h2>
          <div className="flex flex-wrap gap-2">
            {todayRecords.map(r => (
              <div key={r.id} className="flex items-center gap-1.5 bg-green-500/10 border border-green-500/20 rounded-full px-3 py-1">
                <UserCheck className="w-3.5 h-3.5 text-green-400" />
                <span className="text-xs text-green-300">{r.memberName}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by member name..."
          className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-orange-500" />
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-6 w-6 border-2 border-orange-500 border-t-transparent" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-slate-500">No attendance records found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700 text-slate-400 text-left">
                  <th className="px-4 py-3 font-medium">Member</th>
                  <th className="px-4 py-3 font-medium">Check-in</th>
                  <th className="px-4 py-3 font-medium hidden sm:table-cell">Check-out</th>
                  <th className="px-4 py-3 font-medium hidden md:table-cell">Notes</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 100).map(r => (
                  <tr key={r.id} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                    <td className="px-4 py-3 text-white font-medium">{r.memberName}</td>
                    <td className="px-4 py-3 text-slate-400">{formatDateTime(r.checkInAt)}</td>
                    <td className="px-4 py-3 text-slate-400 hidden sm:table-cell">{r.checkOutAt ? formatDateTime(r.checkOutAt) : <span className="text-green-400">Active</span>}</td>
                    <td className="px-4 py-3 text-slate-500 hidden md:table-cell">{r.notes ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-2xl w-full max-w-sm border border-slate-700">
            <div className="flex items-center justify-between p-6 border-b border-slate-700">
              <h2 className="text-lg font-semibold text-white">Check In Member</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={e => { e.preventDefault(); checkInMutation.mutate(); }} className="p-6 space-y-4">
              {checkInMutation.error && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2 text-red-400 text-sm">{(checkInMutation.error as Error).message}</div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Member</label>
                <select value={memberId} onChange={e => setMemberId(e.target.value)} required
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-orange-500">
                  <option value="">Select member...</option>
                  {members.filter(m => m.status === "active").map(m => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Notes (optional)</label>
                <input type="text" value={notes} onChange={e => setNotes(e.target.value)}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-orange-500"
                  placeholder="Any notes..." />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 bg-slate-700 hover:bg-slate-600 text-white rounded-lg py-2.5 text-sm font-medium transition-colors">Cancel</button>
                <button type="submit" disabled={checkInMutation.isPending} className="flex-1 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white rounded-lg py-2.5 text-sm font-medium transition-colors">
                  {checkInMutation.isPending ? "Checking in..." : "Check In"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
