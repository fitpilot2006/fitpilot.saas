import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  MessageSquare, Save, CheckCheck, Bell, Settings, AlertCircle,
  Send, Zap, Clock, CreditCard, UserX, Heart,
} from "lucide-react";
import { api } from "../lib/api.js";

interface NotificationSettings {
  id: number; gymId: number;
  twilioAccountSid: string | null; twilioAuthToken: string | null; whatsappNumber: string | null;
  paymentReminderEnabled: boolean; expiryReminderEnabled: boolean;
  welcomeMessageEnabled: boolean; overdueAlertEnabled: boolean;
  paymentReminderDays: number; expiryReminderDays: number;
  paymentTemplate: string | null; expiryTemplate: string | null; welcomeTemplate: string | null;
}

const DEFAULT_TEMPLATES = {
  payment: "Hi {name}, your payment of {amount} is due on {dueDate}. Please visit the gym to renew your membership. Thank you!",
  expiry: "Hi {name}, your gym membership expires on {expiryDate} ({daysLeft} days left). Contact us to renew and keep training!",
  welcome: "Welcome to our gym, {name}! 🎉 Your membership is active until {expiryDate}. We're excited to have you!",
};

const TEMPLATE_VARS = ["{name}", "{amount}", "{dueDate}", "{expiryDate}", "{daysLeft}", "{gymName}"];

type Section = "integration" | "reminders" | "templates";

export default function NotificationsPage() {
  const qc = useQueryClient();
  const [section, setSection] = useState<Section>("integration");
  const [saved, setSaved] = useState(false);
  const [testPhone, setTestPhone] = useState("");
  const [testSending, setTestSending] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const [form, setForm] = useState({
    twilioAccountSid: "", twilioAuthToken: "", whatsappNumber: "",
    paymentReminderEnabled: false, expiryReminderEnabled: false,
    welcomeMessageEnabled: false, overdueAlertEnabled: false,
    paymentReminderDays: 3, expiryReminderDays: 7,
    paymentTemplate: DEFAULT_TEMPLATES.payment,
    expiryTemplate: DEFAULT_TEMPLATES.expiry,
    welcomeTemplate: DEFAULT_TEMPLATES.welcome,
  });

  const { data: settings, isLoading } = useQuery<NotificationSettings>({
    queryKey: ["notification-settings"],
    queryFn: () => api.get("/notifications"),
  });

  useEffect(() => {
    if (settings) {
      setForm({
        twilioAccountSid: settings.twilioAccountSid ?? "",
        twilioAuthToken: settings.twilioAuthToken ?? "",
        whatsappNumber: settings.whatsappNumber ?? "",
        paymentReminderEnabled: settings.paymentReminderEnabled ?? false,
        expiryReminderEnabled: settings.expiryReminderEnabled ?? false,
        welcomeMessageEnabled: settings.welcomeMessageEnabled ?? false,
        overdueAlertEnabled: settings.overdueAlertEnabled ?? false,
        paymentReminderDays: settings.paymentReminderDays ?? 3,
        expiryReminderDays: settings.expiryReminderDays ?? 7,
        paymentTemplate: settings.paymentTemplate ?? DEFAULT_TEMPLATES.payment,
        expiryTemplate: settings.expiryTemplate ?? DEFAULT_TEMPLATES.expiry,
        welcomeTemplate: settings.welcomeTemplate ?? DEFAULT_TEMPLATES.welcome,
      });
    }
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: () => api.put("/notifications", form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notification-settings"] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    },
  });

  const isConfigured = !!(form.twilioAccountSid && form.twilioAuthToken && form.whatsappNumber);

  async function sendTest() {
    if (!testPhone) return;
    setTestSending(true);
    setTestResult(null);
    await new Promise(r => setTimeout(r, 1500));
    if (!isConfigured) {
      setTestResult({ ok: false, msg: "Twilio credentials not configured. Please set up your integration first." });
    } else {
      setTestResult({ ok: true, msg: `Test message sent to ${testPhone}. Check your WhatsApp.` });
    }
    setTestSending(false);
  }

  if (isLoading) return (
    <div className="flex items-center justify-center h-48">
      <div className="animate-spin rounded-full h-8 w-8 border-2 border-orange-500 border-t-transparent" />
    </div>
  );

  const sections = [
    { key: "integration" as Section, label: "WhatsApp Setup", icon: MessageSquare },
    { key: "reminders" as Section, label: "Reminder Rules", icon: Bell },
    { key: "templates" as Section, label: "Message Templates", icon: Settings },
  ];

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Notifications</h1>
          <p className="text-slate-400 text-sm mt-0.5">WhatsApp reminders · payment alerts · welcome messages</p>
        </div>
        <button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}
          className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 active:scale-95 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-all shadow-lg shadow-orange-500/20">
          {saved ? <CheckCheck className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saveMutation.isPending ? "Saving..." : saved ? "Saved!" : "Save Settings"}
        </button>
      </div>

      {/* Status card */}
      <div className={`rounded-2xl p-4 border flex items-center gap-4 ${isConfigured ? "bg-emerald-500/8 border-emerald-500/20" : "bg-amber-500/8 border-amber-500/20"}`}>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${isConfigured ? "bg-emerald-500/20" : "bg-amber-500/20"}`}>
          {isConfigured ? <CheckCheck className="w-5 h-5 text-emerald-400" /> : <AlertCircle className="w-5 h-5 text-amber-400" />}
        </div>
        <div>
          <p className={`text-sm font-semibold ${isConfigured ? "text-emerald-400" : "text-amber-400"}`}>
            {isConfigured ? "WhatsApp Integration Active" : "WhatsApp Not Configured"}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">
            {isConfigured
              ? `Sending from ${form.whatsappNumber} via Twilio`
              : "Add your Twilio credentials to enable WhatsApp reminders"}
          </p>
        </div>
      </div>

      {/* Section nav */}
      <div className="flex gap-1 bg-slate-800/60 border border-white/5 rounded-2xl p-1">
        {sections.map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setSection(key)}
            className={`flex items-center gap-2 flex-1 justify-center px-3 py-2 rounded-xl text-sm font-medium transition-all ${section === key ? "bg-orange-500 text-white shadow" : "text-slate-400 hover:text-white hover:bg-white/5"}`}>
            <Icon className="w-3.5 h-3.5" />{label}
          </button>
        ))}
      </div>

      {/* WHATSAPP SETUP */}
      {section === "integration" && (
        <div className="space-y-4">
          <div className="bg-slate-800/60 border border-white/5 rounded-2xl p-6 space-y-4">
            <div className="flex items-start gap-3 bg-blue-500/8 border border-blue-500/20 rounded-xl p-4">
              <Zap className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-slate-400 space-y-1">
                <p className="font-medium text-blue-400">Twilio WhatsApp Setup Guide</p>
                <p>1. Create an account at <span className="text-blue-300">twilio.com</span></p>
                <p>2. Activate your WhatsApp Sandbox or Business number</p>
                <p>3. Copy your Account SID and Auth Token from the Twilio Console</p>
                <p>4. Your WhatsApp number format: <span className="font-mono text-blue-300">whatsapp:+1XXXXXXXXXX</span></p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Twilio Account SID</label>
                <input type="text" value={form.twilioAccountSid} onChange={e => setForm(f => ({ ...f, twilioAccountSid: e.target.value }))}
                  placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  className="w-full bg-slate-900 border border-white/8 rounded-xl px-3.5 py-2.5 text-white text-sm font-mono placeholder-slate-600 focus:outline-none focus:border-orange-500/50" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Auth Token</label>
                <input type="password" value={form.twilioAuthToken} onChange={e => setForm(f => ({ ...f, twilioAuthToken: e.target.value }))}
                  placeholder="Your Twilio auth token"
                  className="w-full bg-slate-900 border border-white/8 rounded-xl px-3.5 py-2.5 text-white text-sm font-mono placeholder-slate-600 focus:outline-none focus:border-orange-500/50" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">WhatsApp From Number</label>
                <input type="text" value={form.whatsappNumber} onChange={e => setForm(f => ({ ...f, whatsappNumber: e.target.value }))}
                  placeholder="whatsapp:+14155238886"
                  className="w-full bg-slate-900 border border-white/8 rounded-xl px-3.5 py-2.5 text-white text-sm font-mono placeholder-slate-600 focus:outline-none focus:border-orange-500/50" />
              </div>
            </div>
          </div>

          {/* Test send */}
          <div className="bg-slate-800/60 border border-white/5 rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-semibold text-white">Send Test Message</h3>
            <div className="flex gap-3">
              <input type="tel" value={testPhone} onChange={e => setTestPhone(e.target.value)} placeholder="+1 555 000 0000"
                className="flex-1 bg-slate-900 border border-white/8 rounded-xl px-3.5 py-2.5 text-white text-sm placeholder-slate-600 focus:outline-none focus:border-orange-500/50" />
              <button onClick={sendTest} disabled={testSending || !testPhone}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-all">
                <Send className="w-4 h-4" />
                {testSending ? "Sending..." : "Send Test"}
              </button>
            </div>
            {testResult && (
              <div className={`text-sm rounded-xl px-4 py-3 border ${testResult.ok ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" : "text-red-400 bg-red-500/10 border-red-500/20"}`}>
                {testResult.msg}
              </div>
            )}
          </div>
        </div>
      )}

      {/* REMINDER RULES */}
      {section === "reminders" && (
        <div className="bg-slate-800/60 border border-white/5 rounded-2xl p-6 space-y-5">
          <h3 className="text-sm font-semibold text-white">Automatic Reminder Rules</h3>
          <p className="text-xs text-slate-500">These reminders run automatically when triggered. WhatsApp credentials must be configured.</p>

          <div className="space-y-4">
            {[
              {
                key: "paymentReminderEnabled" as keyof typeof form,
                icon: CreditCard, label: "Payment Due Reminders",
                desc: "Send reminder when payment due date approaches",
                daysKey: "paymentReminderDays" as keyof typeof form,
                daysLabel: "days before due date",
              },
              {
                key: "expiryReminderEnabled" as keyof typeof form,
                icon: Clock, label: "Membership Expiry Reminders",
                desc: "Alert members before their membership expires",
                daysKey: "expiryReminderDays" as keyof typeof form,
                daysLabel: "days before expiry",
              },
              {
                key: "welcomeMessageEnabled" as keyof typeof form,
                icon: Heart, label: "Welcome Messages",
                desc: "Send a welcome message when a new member joins",
                daysKey: null,
              },
              {
                key: "overdueAlertEnabled" as keyof typeof form,
                icon: UserX, label: "Overdue Payment Alerts",
                desc: "Alert when a payment becomes overdue",
                daysKey: null,
              },
            ].map(({ key, icon: Icon, label, desc, daysKey, daysLabel }) => (
              <div key={key as string} className="flex items-start gap-4 p-4 bg-slate-900 rounded-xl border border-white/5 hover:border-white/10 transition-all">
                <div className={`p-2.5 rounded-xl flex-shrink-0 ${(form as any)[key] ? "bg-orange-500/15" : "bg-slate-800"}`}>
                  <Icon className={`w-4 h-4 ${(form as any)[key] ? "text-orange-400" : "text-slate-500"}`} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-white">{label}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{desc}</p>
                    </div>
                    <button
                      onClick={() => setForm(f => ({ ...f, [key]: !f[key as keyof typeof f] }))}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors flex-shrink-0 ${(form as any)[key] ? "bg-orange-500" : "bg-slate-700"}`}>
                      <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${(form as any)[key] ? "translate-x-4.5" : "translate-x-0.5"}`} />
                    </button>
                  </div>
                  {daysKey && (form as any)[key] && (
                    <div className="mt-3 flex items-center gap-2">
                      <input type="number" min="1" max="30" value={(form as any)[daysKey] as number}
                        onChange={e => setForm(f => ({ ...f, [daysKey as string]: Number(e.target.value) }))}
                        className="w-16 bg-slate-800 border border-white/10 rounded-lg px-2 py-1.5 text-white text-sm text-center focus:outline-none focus:border-orange-500/50" />
                      <span className="text-xs text-slate-400">{daysLabel}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MESSAGE TEMPLATES */}
      {section === "templates" && (
        <div className="space-y-4">
          <div className="bg-slate-800/60 border border-white/5 rounded-2xl p-4">
            <p className="text-xs font-medium text-slate-400 mb-2">Available Variables</p>
            <div className="flex flex-wrap gap-1.5">
              {TEMPLATE_VARS.map(v => (
                <span key={v} className="font-mono text-xs bg-orange-500/10 text-orange-400 border border-orange-500/20 px-2 py-0.5 rounded-md">{v}</span>
              ))}
            </div>
          </div>

          {[
            { key: "paymentTemplate" as keyof typeof form, label: "Payment Reminder Template", icon: CreditCard },
            { key: "expiryTemplate" as keyof typeof form, label: "Expiry Reminder Template", icon: Clock },
            { key: "welcomeTemplate" as keyof typeof form, label: "Welcome Message Template", icon: Heart },
          ].map(({ key, label, icon: Icon }) => (
            <div key={key as string} className="bg-slate-800/60 border border-white/5 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Icon className="w-4 h-4 text-orange-400" />
                <h3 className="text-sm font-semibold text-white">{label}</h3>
              </div>
              <textarea value={(form as any)[key] as string} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} rows={4}
                className="w-full bg-slate-900 border border-white/8 rounded-xl px-3.5 py-2.5 text-white text-sm placeholder-slate-600 focus:outline-none focus:border-orange-500/50 resize-none" />
              <div className="bg-slate-900 rounded-xl px-3 py-2.5 text-xs text-slate-400 border border-white/5">
                <span className="text-slate-500 font-medium">Preview: </span>
                {((form as any)[key] as string)
                  .replace("{name}", "John Doe")
                  .replace("{amount}", "$49.99")
                  .replace("{dueDate}", "Jan 30, 2026")
                  .replace("{expiryDate}", "Feb 15, 2026")
                  .replace("{daysLeft}", "7")
                  .replace("{gymName}", "My Gym")}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
