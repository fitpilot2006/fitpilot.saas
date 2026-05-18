import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Dumbbell } from "lucide-react";
import { setAuth } from "../lib/auth.js";
import { api } from "../lib/api.js";

export default function SignupGymPage() {
  const [, navigate] = useLocation();
  const [form, setForm] = useState({ name: "", email: "", password: "", gymName: "", accessCode: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function set(k: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [k]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post<{ token: string; user: any }>("/auth/signup/gym", form);
      setAuth(res.token, res.user);
      navigate("/dashboard");
    } catch (err: any) {
      setError(err.message ?? "Signup failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 px-4">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2 mb-8">
          <Dumbbell className="text-orange-500 w-8 h-8" />
          <h1 className="text-3xl font-bold text-white">GymFlow HQ</h1>
        </div>
        <div className="bg-slate-800 rounded-2xl p-8 border border-slate-700">
          <h2 className="text-xl font-semibold text-white mb-6">Register your gym</h2>
          {error && <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3 mb-4 text-red-400 text-sm">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            {[
              { key: "gymName", label: "Gym Name", type: "text", placeholder: "Elite Fitness" },
              { key: "name", label: "Your Name", type: "text", placeholder: "John Smith" },
              { key: "email", label: "Email", type: "email", placeholder: "you@example.com" },
              { key: "password", label: "Password", type: "password", placeholder: "••••••••" },
              { key: "accessCode", label: "Access Code", type: "text", placeholder: "XXXX-XXXX" },
            ].map(({ key, label, type, placeholder }) => (
              <div key={key}>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">{label}</label>
                <input
                  type={type}
                  value={form[key as keyof typeof form]}
                  onChange={set(key as keyof typeof form)}
                  required
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2.5 text-white placeholder-slate-400 focus:outline-none focus:border-orange-500 text-sm"
                  placeholder={placeholder}
                />
              </div>
            ))}
            <button type="submit" disabled={loading} className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-semibold rounded-lg py-2.5 transition-colors mt-2">
              {loading ? "Creating account..." : "Create gym account"}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-400">
            Already have an account? <Link href="/login" className="text-orange-400 hover:text-orange-300">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
