import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  QrCode, UserCheck, Search, Users, Clock, Camera, CameraOff,
  CheckCircle, XCircle, Zap, X,
} from "lucide-react";
import jsQR from "jsqr";
import { api } from "../lib/api.js";
import { formatDateTime } from "../lib/utils.js";

interface Member {
  id: number; name: string; email: string; phone: string;
  status: string; membershipType: string; membershipExpiry: string;
  qrToken: string | null;
}

interface Attendance {
  id: number; memberId: number; memberName: string;
  checkInAt: string; checkOutAt: string | null;
}

type ScanResult = { success: true; member: Member } | { success: false; error: string } | null;
type Tab = "scanner" | "lookup" | "today";

function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const sz = size === "sm" ? "w-8 h-8 text-xs" : size === "lg" ? "w-16 h-16 text-xl" : "w-10 h-10 text-sm";
  const initials = name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  const colors = ["bg-orange-500", "bg-violet-500", "bg-blue-500", "bg-emerald-500", "bg-rose-500", "bg-amber-500"];
  return (
    <div className={`${sz} ${colors[name.charCodeAt(0) % colors.length]} rounded-full flex items-center justify-center font-bold text-white flex-shrink-0`}>
      {initials}
    </div>
  );
}

export default function StaffPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>("scanner");
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult>(null);
  const [search, setSearch] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animRef = useRef<number>(0);

  const { data: members = [] } = useQuery<Member[]>({
    queryKey: ["members", ""],
    queryFn: () => api.get("/members"),
  });

  const { data: todayAttendance = [] } = useQuery<Attendance[]>({
    queryKey: ["attendance-today"],
    queryFn: () => api.get("/attendance?today=1"),
    refetchInterval: 15_000,
  });

  const checkInMutation = useMutation({
    mutationFn: (memberId: number) => api.post("/attendance", { memberId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance-today"] });
      qc.invalidateQueries({ queryKey: ["dashboard-stats"] });
    },
  });

  function processQRToken(token: string) {
    const member = members.find(m => m.qrToken === token || `MEMBER-${m.id}` === token);
    if (!member) {
      setScanResult({ success: false, error: `No member found for QR: ${token}` });
      return;
    }
    if (member.status !== "active") {
      setScanResult({ success: false, error: `Member "${member.name}" is ${member.status}. Check-in denied.` });
      return;
    }
    checkInMutation.mutate(member.id, {
      onSuccess: () => setScanResult({ success: true, member }),
      onError: (err: Error) => setScanResult({ success: false, error: err.message }),
    });
  }

  function startScanner() {
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }).then(stream => {
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setScanning(true);
      setScanResult(null);
    }).catch(() => setScanResult({ success: false, error: "Camera access denied. Please allow camera permissions." }));
  }

  function stopScanner() {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    cancelAnimationFrame(animRef.current);
    setScanning(false);
  }

  useEffect(() => {
    if (!scanning) return;
    let lastScan = 0;
    function scan() {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: "dontInvert" });
          if (code && code.data && Date.now() - lastScan > 2500) {
            lastScan = Date.now();
            processQRToken(code.data);
          }
        }
      }
      animRef.current = requestAnimationFrame(scan);
    }
    animRef.current = requestAnimationFrame(scan);
    return () => { cancelAnimationFrame(animRef.current); };
  }, [scanning, members]);

  useEffect(() => () => stopScanner(), []);

  const filteredMembers = members.filter(m =>
    !search ||
    m.name.toLowerCase().includes(search.toLowerCase()) ||
    m.email.toLowerCase().includes(search.toLowerCase()) ||
    m.phone.includes(search)
  );

  const now = new Date();
  const todayStart = new Date(now); todayStart.setHours(0, 0, 0, 0);
  const todayCheckins = todayAttendance.filter(a => new Date(a.checkInAt) >= todayStart);

  const tabs = [
    { key: "scanner" as Tab, label: "QR Scanner", icon: QrCode },
    { key: "lookup" as Tab, label: "Member Lookup", icon: Search },
    { key: "today" as Tab, label: `Today (${todayCheckins.length})`, icon: Clock },
  ];

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Staff Panel</h1>
        <p className="text-slate-400 text-sm mt-0.5">Quick attendance check-in — QR scanner or manual lookup</p>
      </div>

      <div className="flex gap-1 bg-slate-800/60 border border-white/5 rounded-xl p-1">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => { setTab(key); if (key !== "scanner") stopScanner(); }}
            className={`flex items-center gap-2 flex-1 justify-center px-3 py-2 rounded-lg text-sm font-medium transition-all ${tab === key ? "bg-orange-500 text-white shadow" : "text-slate-400 hover:text-white"}`}>
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>

      {/* QR SCANNER */}
      {tab === "scanner" && (
        <div className="space-y-4">
          <div className="relative bg-slate-900 border border-white/5 rounded-2xl overflow-hidden" style={{ minHeight: 320 }}>
            {scanning ? (
              <>
                <video ref={videoRef} className="w-full h-72 object-cover" playsInline muted />
                <canvas ref={canvasRef} className="hidden" />
                {/* Scanner overlay */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-52 h-52 relative">
                    <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-orange-400 rounded-tl" />
                    <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-orange-400 rounded-tr" />
                    <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-orange-400 rounded-bl" />
                    <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-orange-400 rounded-br" />
                    <div className="absolute top-1/2 -translate-y-1/2 left-0 w-full h-0.5 bg-orange-400/50 animate-pulse" />
                  </div>
                </div>
                <button onClick={stopScanner}
                  className="absolute top-3 right-3 bg-black/60 backdrop-blur text-white p-2 rounded-xl hover:bg-red-500/80 transition-colors">
                  <X className="w-4 h-4" />
                </button>
                <p className="absolute bottom-3 left-1/2 -translate-x-1/2 text-xs text-white/70 bg-black/40 backdrop-blur px-3 py-1 rounded-full">
                  Point camera at member QR code
                </p>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-72 gap-4">
                <div className="w-16 h-16 bg-orange-500/10 rounded-2xl flex items-center justify-center">
                  <QrCode className="w-8 h-8 text-orange-400" />
                </div>
                <div className="text-center">
                  <p className="text-white font-medium">QR Attendance Scanner</p>
                  <p className="text-slate-500 text-sm mt-1">Scan member QR codes to auto check-in</p>
                </div>
                <button onClick={startScanner}
                  className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-6 py-2.5 rounded-xl font-semibold text-sm transition-all shadow-lg shadow-orange-500/25 active:scale-95">
                  <Camera className="w-4 h-4" /> Start Scanner
                </button>
              </div>
            )}
          </div>

          {/* Scan result */}
          {scanResult && (
            <div className={`rounded-2xl p-5 border ${scanResult.success ? "bg-emerald-500/10 border-emerald-500/30" : "bg-red-500/10 border-red-500/30"}`}>
              {scanResult.success ? (
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-emerald-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                    <CheckCircle className="w-7 h-7 text-emerald-400" />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-emerald-400 text-lg">Check-in Successful!</p>
                    <p className="text-white font-medium">{scanResult.member.name}</p>
                    <p className="text-slate-400 text-xs capitalize">{scanResult.member.membershipType} · {scanResult.member.email}</p>
                  </div>
                  <Avatar name={scanResult.member.name} size="lg" />
                </div>
              ) : (
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                    <XCircle className="w-7 h-7 text-red-400" />
                  </div>
                  <div>
                    <p className="font-bold text-red-400">Check-in Failed</p>
                    <p className="text-slate-300 text-sm mt-0.5">{scanResult.error}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* MEMBER LOOKUP */}
      {tab === "lookup" && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search member by name, email or phone..."
              className="w-full bg-slate-800/60 border border-white/5 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-orange-500/50" />
          </div>
          <div className="space-y-2">
            {filteredMembers.slice(0, 20).map(m => {
              const alreadyCheckedIn = todayCheckins.some(a => a.memberId === m.id);
              return (
                <div key={m.id} className="flex items-center gap-3 bg-slate-800/60 border border-white/5 rounded-2xl px-4 py-3 hover:border-white/10 transition-all">
                  <Avatar name={m.name} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">{m.name}</p>
                    <p className="text-xs text-slate-500 truncate">{m.email}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${
                      m.status === "active" ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400"
                    }`}>{m.status}</span>
                    {alreadyCheckedIn ? (
                      <span className="text-xs bg-blue-500/15 text-blue-400 px-2.5 py-1 rounded-lg flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" /> Checked In
                      </span>
                    ) : (
                      <button
                        onClick={() => {
                          if (m.status !== "active") {
                            setScanResult({ success: false, error: `Member "${m.name}" is ${m.status}` });
                            setTab("scanner");
                            return;
                          }
                          checkInMutation.mutate(m.id, {
                            onSuccess: () => setScanResult({ success: true, member: m }),
                          });
                          setTab("scanner");
                        }}
                        disabled={checkInMutation.isPending || m.status !== "active"}
                        className="flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-40 text-white text-xs px-3 py-1.5 rounded-lg font-medium transition-all">
                        <Zap className="w-3 h-3" /> Check In
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {filteredMembers.length === 0 && (
              <div className="text-center py-12 text-slate-500">
                <Users className="w-8 h-8 mx-auto mb-3 text-slate-700" />
                <p>No members found</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TODAY'S CHECK-INS */}
      {tab === "today" && (
        <div className="space-y-3">
          <div className="bg-gradient-to-r from-orange-500/15 to-amber-500/10 border border-orange-500/25 rounded-2xl px-5 py-4">
            <p className="text-xs text-orange-400 uppercase tracking-wider font-medium">Today's Check-ins</p>
            <p className="text-3xl font-bold text-white mt-1">{todayCheckins.length}</p>
            <p className="text-xs text-slate-400 mt-0.5">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
          </div>

          {todayCheckins.length === 0 ? (
            <div className="text-center py-12">
              <Clock className="w-8 h-8 text-slate-700 mx-auto mb-3" />
              <p className="text-slate-500">No check-ins yet today</p>
            </div>
          ) : (
            <div className="space-y-2">
              {[...todayCheckins].reverse().map(a => (
                <div key={a.id} className="flex items-center gap-3 bg-slate-800/60 border border-white/5 rounded-xl px-4 py-3">
                  <div className="w-8 h-8 bg-emerald-500/15 rounded-lg flex items-center justify-center flex-shrink-0">
                    <UserCheck className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-white">{a.memberName}</p>
                    <p className="text-xs text-slate-500">{formatDateTime(a.checkInAt)}</p>
                  </div>
                  {a.checkOutAt && (
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Out {formatDateTime(a.checkOutAt)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
