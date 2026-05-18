import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Save } from "lucide-react";
import { api } from "../lib/api.js";

interface Branding {
  id: number;
  gymName: string;
  tagline: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string | null;
  themeName: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
}

export default function BrandingPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState<Partial<Branding>>({});
  const [saved, setSaved] = useState(false);

  const { data: branding, isLoading } = useQuery<Branding>({
    queryKey: ["branding"],
    queryFn: () => api.get("/branding"),
  });

  useEffect(() => {
    if (branding) setForm(branding);
  }, [branding]);

  const updateMutation = useMutation({
    mutationFn: () => api.put("/branding", form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["branding"] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    },
  });

  function set(k: keyof Branding) {
    return (e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [k]: e.target.value }));
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-orange-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Branding</h1>
        <p className="text-slate-400 text-sm mt-1">Customize your gym's identity</p>
      </div>

      <form onSubmit={e => { e.preventDefault(); updateMutation.mutate(); }} className="space-y-6">
        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 space-y-4">
          <h2 className="text-base font-semibold text-white">Identity</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { k: "gymName", label: "Gym Name" },
              { k: "tagline", label: "Tagline" },
              { k: "logoUrl", label: "Logo URL" },
              { k: "bannerUrl", label: "Banner URL" },
            ].map(({ k, label }) => (
              <div key={k}>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">{label}</label>
                <input type="text" value={(form as any)[k] ?? ""} onChange={set(k as keyof Branding)}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-orange-500" />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 space-y-4">
          <h2 className="text-base font-semibold text-white">Colors</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { k: "primaryColor", label: "Primary Color" },
              { k: "secondaryColor", label: "Secondary Color" },
              { k: "accentColor", label: "Accent Color" },
            ].map(({ k, label }) => (
              <div key={k}>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">{label}</label>
                <div className="flex gap-2 items-center">
                  <input type="color" value={(form as any)[k] ?? "#ffffff"}
                    onChange={set(k as keyof Branding)}
                    className="w-10 h-9 rounded cursor-pointer bg-slate-700 border border-slate-600 p-0.5" />
                  <input type="text" value={(form as any)[k] ?? ""} onChange={set(k as keyof Branding)}
                    className="flex-1 bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-orange-500" />
                </div>
              </div>
            ))}
          </div>

          <div>
            <div className="flex items-center gap-3 mt-2">
              <div className="w-10 h-10 rounded-lg" style={{ backgroundColor: (form as any).primaryColor ?? "#f97316" }} />
              <div className="w-10 h-10 rounded-lg" style={{ backgroundColor: (form as any).secondaryColor ?? "#1e293b" }} />
              {(form as any).accentColor && <div className="w-10 h-10 rounded-lg" style={{ backgroundColor: (form as any).accentColor }} />}
              <span className="text-xs text-slate-500">Color preview</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 space-y-4">
          <h2 className="text-base font-semibold text-white">Contact Info</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { k: "address", label: "Address" },
              { k: "phone", label: "Phone" },
              { k: "email", label: "Email" },
              { k: "website", label: "Website" },
            ].map(({ k, label }) => (
              <div key={k}>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">{label}</label>
                <input type="text" value={(form as any)[k] ?? ""} onChange={set(k as keyof Branding)}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-orange-500" />
              </div>
            ))}
          </div>
        </div>

        {updateMutation.error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3 text-red-400 text-sm">
            {(updateMutation.error as Error).message}
          </div>
        )}

        <button type="submit" disabled={updateMutation.isPending}
          className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white px-6 py-2.5 rounded-lg font-medium transition-colors">
          <Save className="w-4 h-4" />
          {updateMutation.isPending ? "Saving..." : saved ? "Saved!" : "Save Changes"}
        </button>
      </form>
    </div>
  );
}
