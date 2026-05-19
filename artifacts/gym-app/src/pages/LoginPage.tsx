import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Dumbbell, Eye, EyeOff, ChevronRight, Building2, User, ArrowLeft } from "lucide-react";
import { setAuth } from "../lib/auth.js";
import { api } from "../lib/api.js";

type Mode = "choose" | "owner-login" | "member-login" | "choose-signup";

export default function LoginPage() {
  const [, navigate] = useLocation();
  const [mode, setMode] = useState<Mode>("choose");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post<{ token: string; user: any }>("/auth/login", { email, password });
      setAuth(res.token, res.user);
      if (res.user.role === "member") {
        navigate("/member-portal");
      } else {
        navigate("/dashboard");
      }
    } catch (err: any) {
      setError(err.message ?? "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 px-4 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-orange-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-violet-500/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-12 h-12 bg-orange-500 rounded-2xl flex items-center justify-center shadow-lg shadow-orange-500/30">
            <Dumbbell className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white leading-tight">GymFlow HQ</h1>
            <p className="text-xs text-slate-500">Gym Management Platform</p>
          </div>
        </div>

        {/* CHOOSE MODE */}
        {mode === "choose" && (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <h2 className="text-xl font-semibold text-white">Welcome back</h2>
              <p className="text-slate-400 text-sm mt-1">Choose how you want to sign in</p>
            </div>

            <button
              onClick={() => setMode("owner-login")}
              className="w-full flex items-center gap-4 bg-slate-800/80 hover:bg-slate-800 border border-white/8 hover:border-orange-500/40 rounded-2xl p-5 transition-all group text-left"
            >
              <div className="w-12 h-12 bg-orange-500/15 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-orange-500/25 transition-colors">
                <Building2 className="w-6 h-6 text-orange-400" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-white">Gym Owner / Staff</p>
                <p className="text-xs text-slate-400 mt-0.5">Manage your gym, members & finances</p>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-600 group-hover:text-orange-400 transition-colors" />
            </button>

            <button
              onClick={() => setMode("member-login")}
              className="w-full flex items-center gap-4 bg-slate-800/80 hover:bg-slate-800 border border-white/8 hover:border-violet-500/40 rounded-2xl p-5 transition-all group text-left"
            >
              <div className="w-12 h-12 bg-violet-500/15 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-violet-500/25 transition-colors">
                <User className="w-6 h-6 text-violet-400" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-white">Gym Member</p>
                <p className="text-xs text-slate-400 mt-0.5">View your membership, QR code & workouts</p>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-600 group-hover:text-violet-400 transition-colors" />
            </button>

            <div className="pt-2 text-center">
              <p className="text-sm text-slate-500">
                New here?{" "}
                <button onClick={() => setMode("choose-signup")} className="text-orange-400 hover:text-orange-300 font-medium">
                  Create an account
                </button>
              </p>
            </div>
          </div>
        )}

        {/* OWNER LOGIN */}
        {mode === "owner-login" && (
          <div className="bg-slate-800/80 rounded-2xl p-8 border border-white/8">
            <div className="flex items-center gap-3 mb-6">
              <button onClick={() => { setMode("choose"); setError(""); }} className="text-slate-500 hover:text-white transition-colors">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h2 className="text-lg font-semibold text-white">Gym Owner Sign In</h2>
                <p className="text-xs text-slate-400 mt-0.5">Access your gym dashboard</p>
              </div>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 mb-4 text-red-400 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Email</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                  className="w-full bg-slate-900 border border-white/8 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-600 focus:outline-none focus:border-orange-500/60 text-sm"
                  placeholder="you@example.com" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Password</label>
                <div className="relative">
                  <input type={showPw ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} required
                    className="w-full bg-slate-900 border border-white/8 rounded-xl px-3.5 py-2.5 pr-10 text-white placeholder-slate-600 focus:outline-none focus:border-orange-500/60 text-sm"
                    placeholder="••••••••" />
                  <button type="button" onClick={() => setShowPw(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors">
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={loading}
                className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-semibold rounded-xl py-2.5 transition-all shadow-lg shadow-orange-500/20 active:scale-[0.98]">
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-slate-500">
              No account? <Link href="/signup/gym" className="text-orange-400 hover:text-orange-300">Register your gym</Link>
            </p>
          </div>
        )}

        {/* MEMBER LOGIN */}
        {mode === "member-login" && (
          <div className="bg-slate-800/80 rounded-2xl p-8 border border-white/8">
            <div className="flex items-center gap-3 mb-6">
              <button onClick={() => { setMode("choose"); setError(""); }} className="text-slate-500 hover:text-white transition-colors">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h2 className="text-lg font-semibold text-white">Member Sign In</h2>
                <p className="text-xs text-slate-400 mt-0.5">Access your membership portal</p>
              </div>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 mb-4 text-red-400 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Email</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                  className="w-full bg-slate-900 border border-white/8 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-600 focus:outline-none focus:border-violet-500/60 text-sm"
                  placeholder="you@example.com" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Password</label>
                <div className="relative">
                  <input type={showPw ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} required
                    className="w-full bg-slate-900 border border-white/8 rounded-xl px-3.5 py-2.5 pr-10 text-white placeholder-slate-600 focus:outline-none focus:border-violet-500/60 text-sm"
                    placeholder="••••••••" />
                  <button type="button" onClick={() => setShowPw(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors">
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={loading}
                className="w-full bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white font-semibold rounded-xl py-2.5 transition-all shadow-lg shadow-violet-500/20 active:scale-[0.98]">
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-slate-500">
              Not a member yet? <Link href="/signup/member" className="text-violet-400 hover:text-violet-300">Join with a code</Link>
            </p>
          </div>
        )}

        {/* CHOOSE SIGNUP */}
        {mode === "choose-signup" && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 mb-6">
              <button onClick={() => setMode("choose")} className="text-slate-500 hover:text-white transition-colors">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h2 className="text-lg font-semibold text-white">Create an account</h2>
                <p className="text-slate-400 text-sm mt-0.5">Choose your account type</p>
              </div>
            </div>

            <Link href="/signup/gym">
              <div className="w-full flex items-center gap-4 bg-slate-800/80 hover:bg-slate-800 border border-white/8 hover:border-orange-500/40 rounded-2xl p-5 transition-all group cursor-pointer">
                <div className="w-12 h-12 bg-orange-500/15 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-orange-500/25 transition-colors">
                  <Building2 className="w-6 h-6 text-orange-400" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-white">Register a Gym</p>
                  <p className="text-xs text-slate-400 mt-0.5">Requires an access code from platform admin</p>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-600 group-hover:text-orange-400 transition-colors" />
              </div>
            </Link>

            <Link href="/signup/member">
              <div className="w-full flex items-center gap-4 bg-slate-800/80 hover:bg-slate-800 border border-white/8 hover:border-violet-500/40 rounded-2xl p-5 transition-all group cursor-pointer">
                <div className="w-12 h-12 bg-violet-500/15 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-violet-500/25 transition-colors">
                  <User className="w-6 h-6 text-violet-400" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-white">Join as Member</p>
                  <p className="text-xs text-slate-400 mt-0.5">Use your gym's join code to sign up</p>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-600 group-hover:text-violet-400 transition-colors" />
              </div>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
