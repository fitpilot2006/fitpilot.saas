import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Save, Palette, Type, Image, Globe, Eye, CheckCheck, Sparkles } from "lucide-react";
import { api } from "../lib/api.js";

interface Branding {
  id: number; gymName: string; tagline: string | null;
  logoUrl: string | null; bannerUrl: string | null; thumbnailUrl: string | null;
  primaryColor: string; secondaryColor: string; accentColor: string | null;
  sidebarColor: string | null; cardColor: string | null; buttonColor: string | null;
  themeName: string | null; headingFont: string | null; bodyFont: string | null;
  address: string | null; phone: string | null; email: string | null;
  website: string | null; customCss: string | null;
}

const THEME_PRESETS = [
  { name: "midnight-orange", label: "Midnight Orange", primary: "#f97316", secondary: "#0f172a", sidebar: "#0a0f1e", accent: "#fb923c" },
  { name: "ocean-blue", label: "Ocean Blue", primary: "#3b82f6", secondary: "#0f172a", sidebar: "#0a1628", accent: "#60a5fa" },
  { name: "neon-green", label: "Neon Green", primary: "#22c55e", secondary: "#0a0f0a", sidebar: "#020d02", accent: "#4ade80" },
  { name: "royal-purple", label: "Royal Purple", primary: "#8b5cf6", secondary: "#0f0a1e", sidebar: "#0a0816", accent: "#a78bfa" },
  { name: "premium-gold", label: "Premium Gold", primary: "#f59e0b", secondary: "#111008", sidebar: "#0a0900", accent: "#fbbf24" },
  { name: "rose-red", label: "Rose Red", primary: "#f43f5e", secondary: "#120a0c", sidebar: "#0f0508", accent: "#fb7185" },
];

const FONTS = ["Inter", "Poppins", "Roboto", "Montserrat", "DM Sans", "Nunito", "Raleway", "Outfit"];

type Section = "identity" | "theme" | "colors" | "typography" | "media" | "contact" | "advanced";

export default function BrandingPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState<Partial<Branding>>({});
  const [saved, setSaved] = useState(false);
  const [section, setSection] = useState<Section>("identity");

  const { data: branding, isLoading } = useQuery<Branding>({
    queryKey: ["branding"],
    queryFn: () => api.get("/branding"),
  });

  useEffect(() => { if (branding) setForm(branding); }, [branding]);

  const updateMutation = useMutation({
    mutationFn: () => api.put("/branding", form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["branding"] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    },
  });

  function set<K extends keyof Branding>(k: K) {
    return (val: string) => setForm(f => ({ ...f, [k]: val }));
  }
  function setInput<K extends keyof Branding>(k: K) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm(f => ({ ...f, [k]: e.target.value }));
  }

  function applyTheme(preset: typeof THEME_PRESETS[0]) {
    setForm(f => ({
      ...f,
      themeName: preset.name,
      primaryColor: preset.primary,
      secondaryColor: preset.secondary,
      sidebarColor: preset.sidebar,
      accentColor: preset.accent,
      buttonColor: preset.primary,
    }));
  }

  if (isLoading) return (
    <div className="flex items-center justify-center h-48">
      <div className="animate-spin rounded-full h-8 w-8 border-2 border-orange-500 border-t-transparent" />
    </div>
  );

  const tabs: { key: Section; label: string; icon: React.ElementType }[] = [
    { key: "identity", label: "Identity", icon: Globe },
    { key: "theme", label: "Themes", icon: Sparkles },
    { key: "colors", label: "Colors", icon: Palette },
    { key: "typography", label: "Typography", icon: Type },
    { key: "media", label: "Media", icon: Image },
    { key: "contact", label: "Contact", icon: Globe },
    { key: "advanced", label: "Advanced", icon: Eye },
  ];

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Branding Studio</h1>
          <p className="text-slate-400 text-sm mt-0.5">Customize your gym's look and feel</p>
        </div>
        <button onClick={() => updateMutation.mutate()} disabled={updateMutation.isPending}
          className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 active:scale-95 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-all shadow-lg shadow-orange-500/20">
          {saved ? <CheckCheck className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {updateMutation.isPending ? "Saving..." : saved ? "Saved!" : "Save Changes"}
        </button>
      </div>

      {/* Live Preview Banner */}
      <div
        className="rounded-2xl p-5 border border-white/10 relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${form.secondaryColor ?? "#0f172a"} 0%, ${form.primaryColor ?? "#f97316"}22 100%)`,
          borderColor: `${form.primaryColor ?? "#f97316"}30`,
        }}
      >
        <div className="flex items-center gap-3">
          {form.logoUrl ? (
            <img src={form.logoUrl} alt="Logo" className="w-12 h-12 rounded-xl object-cover shadow-lg" />
          ) : (
            <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg font-bold text-lg"
              style={{ background: form.primaryColor ?? "#f97316", color: "#fff" }}>
              {(form.gymName ?? "G")[0]}
            </div>
          )}
          <div>
            <h2 className="text-lg font-bold text-white" style={{ fontFamily: form.headingFont ?? "Inter" }}>
              {form.gymName ?? "Your Gym"}
            </h2>
            <p className="text-sm opacity-70 text-white/80" style={{ fontFamily: form.bodyFont ?? "Inter" }}>
              {form.tagline ?? "Your tagline here"}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="px-3 py-1 rounded-lg text-xs font-semibold text-white" style={{ background: form.primaryColor ?? "#f97316" }}>
              Live Preview
            </span>
          </div>
        </div>
      </div>

      {/* Tab Nav */}
      <div className="flex gap-1 flex-wrap bg-slate-800/60 border border-white/5 rounded-2xl p-1">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setSection(key)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${section === key ? "bg-orange-500 text-white shadow" : "text-slate-400 hover:text-white hover:bg-white/5"}`}>
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={e => { e.preventDefault(); updateMutation.mutate(); }} className="space-y-5">
        {/* Identity */}
        {section === "identity" && (
          <div className="bg-slate-800/60 border border-white/5 rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-white">Gym Identity</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Gym Name *</label>
                <input type="text" value={form.gymName ?? ""} onChange={setInput("gymName")} placeholder="My Awesome Gym"
                  className="w-full bg-slate-900 border border-white/8 rounded-xl px-3.5 py-2.5 text-white text-sm placeholder-slate-600 focus:outline-none focus:border-orange-500/50" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Tagline</label>
                <input type="text" value={form.tagline ?? ""} onChange={setInput("tagline")} placeholder="Train harder, achieve more"
                  className="w-full bg-slate-900 border border-white/8 rounded-xl px-3.5 py-2.5 text-white text-sm placeholder-slate-600 focus:outline-none focus:border-orange-500/50" />
              </div>
            </div>
          </div>
        )}

        {/* Theme Presets */}
        {section === "theme" && (
          <div className="bg-slate-800/60 border border-white/5 rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-white">Theme Presets</h2>
              <p className="text-xs text-slate-500 mt-0.5">Choose a preset to apply a complete color scheme instantly</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {THEME_PRESETS.map(preset => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => applyTheme(preset)}
                  className={`relative flex flex-col gap-2 p-4 rounded-2xl border transition-all text-left hover:scale-105 ${
                    form.themeName === preset.name
                      ? "border-orange-500 bg-orange-500/10"
                      : "border-white/8 bg-slate-900 hover:border-white/20"
                  }`}
                >
                  {form.themeName === preset.name && (
                    <div className="absolute top-2 right-2 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center">
                      <CheckCheck className="w-3 h-3 text-white" />
                    </div>
                  )}
                  <div className="flex gap-1.5">
                    <div className="w-6 h-6 rounded-md shadow" style={{ background: preset.primary }} />
                    <div className="w-6 h-6 rounded-md shadow" style={{ background: preset.accent }} />
                    <div className="w-6 h-6 rounded-md shadow" style={{ background: preset.sidebar }} />
                  </div>
                  <p className="text-xs font-medium text-white">{preset.label}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Colors */}
        {section === "colors" && (
          <div className="bg-slate-800/60 border border-white/5 rounded-2xl p-6 space-y-5">
            <h2 className="text-sm font-semibold text-white">Color Customization</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {([
                { k: "primaryColor", label: "Primary Color" },
                { k: "secondaryColor", label: "Background Color" },
                { k: "accentColor", label: "Accent Color" },
                { k: "sidebarColor", label: "Sidebar Color" },
                { k: "buttonColor", label: "Button Color" },
                { k: "cardColor", label: "Card Color" },
              ] as const).map(({ k, label }) => (
                <div key={k}>
                  <label className="block text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider">{label}</label>
                  <div className="flex gap-2 items-center">
                    <label className="relative cursor-pointer">
                      <input type="color" value={(form as any)[k] ?? "#ffffff"}
                        onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))}
                        className="sr-only" />
                      <div className="w-10 h-10 rounded-xl shadow-lg border border-white/10 cursor-pointer transition-transform hover:scale-110"
                        style={{ background: (form as any)[k] ?? "#ffffff" }} />
                    </label>
                    <input type="text" value={(form as any)[k] ?? ""} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))}
                      placeholder="#000000"
                      className="flex-1 bg-slate-900 border border-white/8 rounded-xl px-3 py-2 text-white text-sm font-mono focus:outline-none focus:border-orange-500/50" />
                  </div>
                </div>
              ))}
            </div>

            {/* Color Preview Strip */}
            <div className="mt-4 p-4 bg-slate-900 rounded-xl border border-white/5">
              <p className="text-xs text-slate-500 mb-3">Preview</p>
              <div className="flex gap-2 flex-wrap">
                {["primaryColor", "secondaryColor", "accentColor", "sidebarColor", "buttonColor", "cardColor"].map(k => {
                  const color = (form as any)[k];
                  if (!color) return null;
                  return (
                    <div key={k} className="flex flex-col items-center gap-1">
                      <div className="w-10 h-10 rounded-xl shadow-md" style={{ background: color }} />
                      <span className="text-xs text-slate-600 font-mono">{color}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Typography */}
        {section === "typography" && (
          <div className="bg-slate-800/60 border border-white/5 rounded-2xl p-6 space-y-5">
            <h2 className="text-sm font-semibold text-white">Typography</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider">Heading Font</label>
                <select value={form.headingFont ?? "Inter"} onChange={setInput("headingFont")}
                  className="w-full bg-slate-900 border border-white/8 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-orange-500/50">
                  {FONTS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
                <p className="mt-2 text-lg font-bold text-white" style={{ fontFamily: form.headingFont ?? "Inter" }}>
                  The quick brown fox
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider">Body Font</label>
                <select value={form.bodyFont ?? "Inter"} onChange={setInput("bodyFont")}
                  className="w-full bg-slate-900 border border-white/8 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-orange-500/50">
                  {FONTS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
                <p className="mt-2 text-sm text-slate-300" style={{ fontFamily: form.bodyFont ?? "Inter" }}>
                  The quick brown fox jumps over the lazy dog.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Media / Assets */}
        {section === "media" && (
          <div className="bg-slate-800/60 border border-white/5 rounded-2xl p-6 space-y-5">
            <h2 className="text-sm font-semibold text-white">Media & Assets</h2>
            <p className="text-xs text-slate-500">Paste image URLs for logos, banners, and thumbnails.</p>
            <div className="space-y-4">
              {([
                { k: "logoUrl", label: "Logo URL", hint: "Recommended: 200×200px square" },
                { k: "bannerUrl", label: "Hero Banner URL", hint: "Recommended: 1920×400px" },
                { k: "thumbnailUrl", label: "Thumbnail URL", hint: "Recommended: 800×600px" },
              ] as const).map(({ k, label, hint }) => (
                <div key={k}>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">{label}</label>
                  <input type="url" value={(form as any)[k] ?? ""} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))}
                    placeholder="https://example.com/image.png"
                    className="w-full bg-slate-900 border border-white/8 rounded-xl px-3.5 py-2.5 text-white text-sm placeholder-slate-600 focus:outline-none focus:border-orange-500/50" />
                  <p className="text-xs text-slate-600 mt-1">{hint}</p>
                  {(form as any)[k] && (
                    <div className="mt-2 relative h-20 bg-slate-900 rounded-xl overflow-hidden border border-white/5">
                      <img src={(form as any)[k]} alt={label} className="w-full h-full object-contain" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Contact */}
        {section === "contact" && (
          <div className="bg-slate-800/60 border border-white/5 rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-white">Contact Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {([
                { k: "address", label: "Address", placeholder: "123 Fitness St, City" },
                { k: "phone", label: "Phone", placeholder: "+1 (555) 000-0000" },
                { k: "email", label: "Email", placeholder: "info@mygym.com" },
                { k: "website", label: "Website", placeholder: "https://mygym.com" },
              ] as const).map(({ k, label, placeholder }) => (
                <div key={k}>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">{label}</label>
                  <input type="text" value={(form as any)[k] ?? ""} onChange={setInput(k)} placeholder={placeholder}
                    className="w-full bg-slate-900 border border-white/8 rounded-xl px-3.5 py-2.5 text-white text-sm placeholder-slate-600 focus:outline-none focus:border-orange-500/50" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Advanced / Custom CSS */}
        {section === "advanced" && (
          <div className="bg-slate-800/60 border border-white/5 rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-white">Custom CSS</h2>
              <p className="text-xs text-slate-500 mt-0.5">Advanced: inject custom styles into your gym portal</p>
            </div>
            <div className="bg-red-500/8 border border-red-500/20 rounded-xl px-4 py-3">
              <p className="text-xs text-red-400">⚠ Incorrect CSS may break the layout. Changes are applied immediately after save.</p>
            </div>
            <textarea
              value={form.customCss ?? ""}
              onChange={setInput("customCss")}
              rows={12}
              placeholder={`/* Custom CSS */\n.sidebar { border-radius: 0; }\n.card { box-shadow: 0 0 20px rgba(249,115,22,0.1); }`}
              className="w-full bg-slate-950 border border-white/8 rounded-xl px-4 py-3 text-emerald-400 text-xs font-mono placeholder-slate-700 focus:outline-none focus:border-orange-500/50 resize-y"
            />
          </div>
        )}

        {updateMutation.error && (
          <div className="bg-red-500/10 border border-red-500/25 rounded-xl px-4 py-3 text-red-400 text-sm">
            {(updateMutation.error as Error).message}
          </div>
        )}

        <button type="submit" disabled={updateMutation.isPending}
          className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 active:scale-95 text-white px-6 py-2.5 rounded-xl font-semibold text-sm transition-all shadow-lg shadow-orange-500/20">
          {saved ? <CheckCheck className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {updateMutation.isPending ? "Saving..." : saved ? "Saved!" : "Save Changes"}
        </button>
      </form>
    </div>
  );
}
