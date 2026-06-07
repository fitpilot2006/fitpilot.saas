import { useState } from "react";
import { Link } from "wouter";
import {
  Users, Calendar, CreditCard, Dumbbell,
  BarChart3, Smartphone, Building2, Zap,
  CheckCircle, ChevronDown, ChevronUp,
  Mail, TrendingUp, Clock, Shield,
  ArrowRight, Menu, X,
} from "lucide-react";

const FEATURES = [
  { icon: Users, title: "Member Management", desc: "Add, edit, and track every gym member with full profile history, membership status, and renewal alerts." },
  { icon: Calendar, title: "Attendance Tracking", desc: "QR-code check-ins, daily logs, and real-time presence monitoring for every member." },
  { icon: CreditCard, title: "Payment Management", desc: "Log payments, track outstanding balances, and get notified before memberships lapse." },
  { icon: BarChart3, title: "Analytics Dashboard", desc: "Revenue trends, member growth, attendance heatmaps — all at a glance." },
  { icon: Shield, title: "Staff Management", desc: "Role-based access for owners, managers, and trainers. Everyone sees only what they need." },
  { icon: Dumbbell, title: "Workout Plans", desc: "Build and assign personalised training plans directly from the platform." },
  { icon: Building2, title: "Multi-Branch Support", desc: "Run multiple gym locations under one account with isolated data per branch." },
  { icon: Smartphone, title: "Mobile Friendly", desc: "Fully responsive — manage your gym from the gym floor, on any device." },
];

const BENEFITS = [
  { icon: Clock, title: "Save Administrative Time", desc: "Automate repetitive tasks like renewal reminders, attendance logs, and payment tracking." },
  { icon: CreditCard, title: "Reduce Missed Payments", desc: "Proactive alerts flag overdue payments before they become write-offs." },
  { icon: TrendingUp, title: "Improve Member Retention", desc: "Track engagement, flag at-risk members, and act before they cancel." },
  { icon: BarChart3, title: "Track Business Growth", desc: "Revenue dashboards show you exactly how your gym is performing month over month." },
  { icon: Building2, title: "Manage Multiple Branches", desc: "Scale from one gym to many without switching between apps or accounts." },
];

const PLANS = [
  {
    name: "Starter",
    price: "$29",
    period: "/month",
    desc: "Perfect for independent gym owners just getting started.",
    features: ["Up to 100 members", "Attendance tracking", "Basic payment logs", "Member portal & QR check-in", "Email support"],
    cta: "Get Started",
    highlight: false,
  },
  {
    name: "Pro",
    price: "$79",
    period: "/month",
    desc: "For growing gyms that need more power and automation.",
    features: ["Up to 500 members", "Everything in Starter", "Staff management", "Workout plan builder", "Advanced analytics", "Renewal automation", "Priority support"],
    cta: "Start Free Trial",
    highlight: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    desc: "For gym chains and large multi-branch operations.",
    features: ["Unlimited members", "Everything in Pro", "Multi-branch management", "Custom integrations", "Dedicated onboarding", "SLA support"],
    cta: "Contact Us",
    highlight: false,
  },
];

const FAQS = [
  {
    q: "How does the free trial work?",
    a: "You can start a free trial by registering your gym with an access code. Contact us at fitpilot.saas@gmail.com to request one — no credit card required during the trial period.",
  },
  {
    q: "How do members access the platform?",
    a: "Each gym gets a unique join code. Members sign up at /signup/member using that code, then access their personal portal with their QR check-in code, workout plans, and membership status.",
  },
  {
    q: "Is my gym's data private from other gyms?",
    a: "Yes. FitPilot is built as a multi-tenant platform with strict data isolation. Every gym operates in its own siloed environment — no gym can see another gym's members, payments, or staff.",
  },
  {
    q: "Can I add multiple staff members?",
    a: "Absolutely. The Pro and Enterprise plans include staff management with role-based access controls, so you can add trainers, front-desk staff, and managers with appropriate permissions.",
  },
  {
    q: "What happens if a member's subscription expires?",
    a: "FitPilot automatically flags expired memberships and surfaces renewal alerts in your dashboard. You can set up automated reminders so neither you nor your members are caught off guard.",
  },
  {
    q: "Can I use FitPilot for multiple gym locations?",
    a: "Yes. Multi-branch support is available on the Pro and Enterprise plans, letting you manage several locations under one platform login with separate data per branch.",
  },
  {
    q: "Is FitPilot mobile-friendly?",
    a: "Fully responsive. The owner/staff dashboard and the member portal work on any device — phone, tablet, or desktop. Members can show their QR code for check-in straight from their phone.",
  },
];

function FAQ({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <button
      onClick={() => setOpen(v => !v)}
      className="w-full text-left bg-white/4 hover:bg-white/6 border border-white/8 rounded-2xl p-5 transition-all"
    >
      <div className="flex items-center justify-between gap-4">
        <span className="font-semibold text-white text-sm leading-relaxed">{q}</span>
        {open ? <ChevronUp className="w-4 h-4 text-[#E10600] flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-white/30 flex-shrink-0" />}
      </div>
      {open && <p className="mt-3 text-sm text-white/50 leading-relaxed">{a}</p>}
    </button>
  );
}

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-black text-white overflow-x-hidden">

      {/* ─── NAV ─────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 bg-black/80 backdrop-blur-xl border-b border-white/6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
          <img src="/fitpilot-logo.png" alt="FitPilot" className="h-9 w-auto" />
          <div className="hidden sm:flex items-center gap-2">
            <Link href="/login">
              <button className="px-4 py-2 text-sm font-medium text-white/60 hover:text-white transition-colors">
                Login
              </button>
            </Link>
            <Link href="/signup/gym">
              <button className="px-4 py-2 bg-[#E10600] hover:bg-red-700 text-white text-sm font-bold rounded-xl transition-all shadow-lg shadow-red-600/30 active:scale-[0.97]">
                Start Free Trial
              </button>
            </Link>
          </div>
          <button onClick={() => setMobileMenuOpen(v => !v)} className="sm:hidden text-white/60 hover:text-white p-1.5 transition-colors">
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
        {mobileMenuOpen && (
          <div className="sm:hidden border-t border-white/6 bg-black px-4 py-4 space-y-2">
            <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
              <button className="w-full text-left px-4 py-3 text-sm text-white/60 hover:text-white transition-colors">Login</button>
            </Link>
            <Link href="/signup/gym" onClick={() => setMobileMenuOpen(false)}>
              <button className="w-full bg-[#E10600] hover:bg-red-700 text-white text-sm font-bold rounded-xl py-3 transition-all">Start Free Trial</button>
            </Link>
          </div>
        )}
      </nav>

      {/* ─── HERO ────────────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-20 pb-28 px-4 sm:px-6">
        {/* Glows */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-60 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-[#E10600]/12 rounded-full blur-3xl" />
          <div className="absolute top-40 -left-40 w-96 h-96 bg-red-900/10 rounded-full blur-3xl" />
          <div className="absolute top-40 -right-40 w-96 h-96 bg-red-900/10 rounded-full blur-3xl" />
        </div>
        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{ backgroundImage: "linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)", backgroundSize: "50px 50px" }} />

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 bg-[#E10600]/10 border border-[#E10600]/25 rounded-full px-4 py-1.5 mb-8">
            <Zap className="w-3.5 h-3.5 text-[#E10600]" />
            <span className="text-xs font-semibold text-[#E10600] uppercase tracking-widest">Powering Stronger Gyms</span>
          </div>
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.05] mb-6">
            Run Your Gym<br />
            <span className="text-[#E10600]">Like a Pro</span>
          </h1>
          <p className="text-lg sm:text-xl text-white/50 max-w-2xl mx-auto leading-relaxed mb-10">
            Manage memberships, attendance, payments, staff, and gym operations from one powerful platform.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/signup/gym">
              <button className="flex items-center gap-2 bg-[#E10600] hover:bg-red-700 active:bg-red-800 text-white font-bold px-7 py-3.5 rounded-2xl text-base transition-all shadow-2xl shadow-red-600/35 active:scale-[0.97]">
                Start Free Trial <ArrowRight className="w-4 h-4" />
              </button>
            </Link>
            <Link href="/login">
              <button className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white font-semibold px-7 py-3.5 rounded-2xl text-base transition-all">
                Login
              </button>
            </Link>
          </div>

          {/* Stats */}
          <div className="mt-16 grid grid-cols-3 gap-4 max-w-md mx-auto">
            {[
              { value: "10k+", label: "Members managed" },
              { value: "500+", label: "Gyms powered" },
              { value: "99.9%", label: "Uptime" },
            ].map(s => (
              <div key={s.label} className="text-center">
                <p className="text-2xl sm:text-3xl font-black text-white">{s.value}</p>
                <p className="text-xs text-white/30 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FEATURES ────────────────────────────────────────── */}
      <section id="features" className="py-24 px-4 sm:px-6 bg-[#080808]">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-xs font-semibold text-[#E10600] uppercase tracking-widest mb-3">Features</p>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight">Everything your gym needs</h2>
            <p className="text-white/40 mt-3 max-w-xl mx-auto text-sm">
              One platform replaces the spreadsheets, WhatsApp groups, and manual notebooks holding your gym back.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="group bg-white/3 hover:bg-white/6 border border-white/6 hover:border-[#E10600]/30 rounded-2xl p-5 transition-all cursor-default">
                <div className="w-10 h-10 bg-[#E10600]/12 group-hover:bg-[#E10600]/20 rounded-xl flex items-center justify-center mb-4 transition-colors">
                  <Icon className="w-5 h-5 text-[#E10600]" />
                </div>
                <h3 className="font-bold text-white text-sm mb-2">{title}</h3>
                <p className="text-xs text-white/40 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── DASHBOARD PREVIEW ───────────────────────────────── */}
      <section className="py-24 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-xs font-semibold text-[#E10600] uppercase tracking-widest mb-3">Platform Preview</p>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight">A command centre for your gym</h2>
            <p className="text-white/40 mt-3 max-w-xl mx-auto text-sm">
              Real-time stats, member lists, attendance charts, and payment summaries — all in one clean dashboard.
            </p>
          </div>

          {/* Mock browser shell */}
          <div className="relative rounded-2xl overflow-hidden border border-white/8 shadow-2xl shadow-black/80 bg-[#0d0d0d]">
            {/* Browser chrome */}
            <div className="flex items-center gap-2 px-4 py-3 bg-[#111] border-b border-white/6">
              <div className="w-3 h-3 rounded-full bg-red-500/60" />
              <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
              <div className="w-3 h-3 rounded-full bg-emerald-500/60" />
              <div className="ml-4 flex-1 bg-white/5 rounded-lg px-4 py-1 text-xs text-white/20 text-center max-w-xs mx-auto">
                app.fitpilot.io/dashboard
              </div>
            </div>
            {/* Mock dashboard content */}
            <div className="p-5 sm:p-6 grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
              {[
                { label: "Total Members", value: "342", change: "+12 this month", color: "#E10600" },
                { label: "Active Today", value: "47", change: "Real-time check-ins", color: "#8b5cf6" },
                { label: "Revenue (Month)", value: "$8,420", change: "+8% vs last month", color: "#10b981" },
                { label: "Pending Payments", value: "5", change: "Needs attention", color: "#f59e0b" },
              ].map(card => (
                <div key={card.label} className="bg-white/4 border border-white/6 rounded-xl p-4">
                  <p className="text-xs text-white/40 mb-1">{card.label}</p>
                  <p className="text-2xl font-black text-white">{card.value}</p>
                  <p className="text-xs mt-1" style={{ color: card.color }}>{card.change}</p>
                </div>
              ))}
            </div>
            <div className="px-5 sm:px-6 pb-6 grid grid-cols-1 lg:grid-cols-3 gap-3">
              {/* Members list mock */}
              <div className="lg:col-span-2 bg-white/3 border border-white/6 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-white/6 flex items-center justify-between">
                  <p className="text-xs font-semibold text-white">Recent Members</p>
                  <span className="text-xs text-[#E10600] font-medium">View all →</span>
                </div>
                <div className="divide-y divide-white/4">
                  {[
                    { name: "Sarah Mitchell", status: "Active", plan: "Pro" },
                    { name: "James Okafor", status: "Active", plan: "Starter" },
                    { name: "Priya Sharma", status: "Expired", plan: "Pro" },
                    { name: "Carlos Ruiz", status: "Active", plan: "Pro" },
                  ].map(m => (
                    <div key={m.name} className="flex items-center gap-3 px-4 py-3">
                      <div className="w-7 h-7 rounded-lg bg-[#E10600]/20 flex items-center justify-center flex-shrink-0 text-xs font-bold text-[#E10600]">
                        {m.name[0]}
                      </div>
                      <p className="text-xs text-white flex-1 font-medium">{m.name}</p>
                      <span className="text-xs text-white/30">{m.plan}</span>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${m.status === "Active" ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400"}`}>
                        {m.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              {/* Attendance mock */}
              <div className="bg-white/3 border border-white/6 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-white/6">
                  <p className="text-xs font-semibold text-white">Today's Attendance</p>
                </div>
                <div className="p-4 space-y-2">
                  {[
                    { time: "06:12", name: "J. Okafor" },
                    { time: "07:05", name: "P. Sharma" },
                    { time: "07:33", name: "S. Mitchell" },
                    { time: "08:17", name: "C. Ruiz" },
                    { time: "09:02", name: "A. Brooks" },
                  ].map(a => (
                    <div key={a.time} className="flex items-center justify-between text-xs">
                      <span className="text-white/30 font-mono">{a.time}</span>
                      <span className="text-white/70">{a.name}</span>
                      <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
                    </div>
                  ))}
                  <div className="mt-3 pt-3 border-t border-white/6 text-center">
                    <p className="text-xs text-white/30">47 check-ins today</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── BENEFITS ────────────────────────────────────────── */}
      <section className="py-24 px-4 sm:px-6 bg-[#080808]">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <div>
            <p className="text-xs font-semibold text-[#E10600] uppercase tracking-widest mb-3">Why FitPilot</p>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-4">Built for gym owners,<br />not accountants</h2>
            <p className="text-white/40 text-sm leading-relaxed">
              FitPilot cuts out the admin noise so you can focus on what actually grows your gym — great coaching, happy members, and a thriving community.
            </p>
          </div>
          <div className="space-y-4">
            {BENEFITS.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-4 bg-white/3 border border-white/6 rounded-2xl p-4">
                <div className="w-10 h-10 bg-[#E10600]/12 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Icon className="w-5 h-5 text-[#E10600]" />
                </div>
                <div>
                  <p className="font-bold text-white text-sm">{title}</p>
                  <p className="text-xs text-white/40 mt-0.5 leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── PRICING ─────────────────────────────────────────── */}
      <section id="pricing" className="py-24 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-xs font-semibold text-[#E10600] uppercase tracking-widest mb-3">Pricing</p>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight">Simple, transparent pricing</h2>
            <p className="text-white/40 mt-3 max-w-lg mx-auto text-sm">
              Start free, scale when you're ready. No hidden fees, no long-term contracts.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {PLANS.map(plan => (
              <div key={plan.name}
                className={`relative rounded-2xl p-6 border flex flex-col ${
                  plan.highlight
                    ? "bg-[#E10600]/8 border-[#E10600]/40 shadow-2xl shadow-red-600/15"
                    : "bg-white/3 border-white/8"
                }`}>
                {plan.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#E10600] text-white text-xs font-bold px-3 py-1 rounded-full">
                    Most Popular
                  </div>
                )}
                <div className="mb-5">
                  <p className="font-black text-white text-lg">{plan.name}</p>
                  <div className="flex items-end gap-1 mt-2">
                    <span className="text-4xl font-black text-white">{plan.price}</span>
                    {plan.period && <span className="text-white/30 text-sm mb-1">{plan.period}</span>}
                  </div>
                  <p className="text-xs text-white/40 mt-2 leading-relaxed">{plan.desc}</p>
                </div>
                <ul className="space-y-2.5 flex-1 mb-6">
                  {plan.features.map(f => (
                    <li key={f} className="flex items-start gap-2.5 text-xs text-white/60">
                      <CheckCircle className="w-3.5 h-3.5 text-[#E10600] flex-shrink-0 mt-0.5" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link href={plan.name === "Enterprise" ? "mailto:fitpilot.saas@gmail.com" : "/signup/gym"}>
                  <button className={`w-full py-3 rounded-xl font-bold text-sm transition-all active:scale-[0.97] ${
                    plan.highlight
                      ? "bg-[#E10600] hover:bg-red-700 text-white shadow-lg shadow-red-600/30"
                      : "bg-white/8 hover:bg-white/14 border border-white/10 text-white"
                  }`}>
                    {plan.cta}
                  </button>
                </Link>
              </div>
            ))}
          </div>
          <p className="text-center text-xs text-white/25 mt-6">
            All plans include a 14-day free trial. No credit card required.
          </p>
        </div>
      </section>

      {/* ─── FAQ ─────────────────────────────────────────────── */}
      <section id="faq" className="py-24 px-4 sm:px-6 bg-[#080808]">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-xs font-semibold text-[#E10600] uppercase tracking-widest mb-3">FAQ</p>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight">Common questions</h2>
          </div>
          <div className="space-y-3">
            {FAQS.map(({ q, a }) => <FAQ key={q} q={q} a={a} />)}
          </div>
        </div>
      </section>

      {/* ─── CONTACT / CTA ───────────────────────────────────── */}
      <section id="contact" className="py-24 px-4 sm:px-6 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-64 bg-[#E10600]/8 rounded-full blur-3xl" />
        </div>
        <div className="max-w-2xl mx-auto text-center relative z-10">
          <p className="text-xs font-semibold text-[#E10600] uppercase tracking-widest mb-3">Get In Touch</p>
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-4">Ready to transform<br />your gym?</h2>
          <p className="text-white/40 text-sm mb-8 leading-relaxed">
            Start your free trial today, or reach out if you have questions. Our team typically responds within a few hours.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-8">
            <Link href="/signup/gym">
              <button className="flex items-center gap-2 bg-[#E10600] hover:bg-red-700 text-white font-bold px-7 py-3.5 rounded-2xl text-sm transition-all shadow-xl shadow-red-600/30 active:scale-[0.97]">
                Start Free Trial <ArrowRight className="w-4 h-4" />
              </button>
            </Link>
            <a href="mailto:fitpilot.saas@gmail.com">
              <button className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white font-semibold px-7 py-3.5 rounded-2xl text-sm transition-all">
                <Mail className="w-4 h-4" /> Email Us
              </button>
            </a>
          </div>
          <a href="mailto:fitpilot.saas@gmail.com" className="text-sm text-white/30 hover:text-white transition-colors">
            fitpilot.saas@gmail.com
          </a>
        </div>
      </section>

      {/* ─── FOOTER ──────────────────────────────────────────── */}
      <footer className="bg-[#080808] border-t border-white/6 px-4 sm:px-6 py-10">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <img src="/fitpilot-logo.png" alt="FitPilot" className="h-8 w-auto mb-2" />
              <p className="text-xs text-white/25">Powering Stronger Gyms</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-white/30">
              <Link href="/login" className="hover:text-white transition-colors">Login</Link>
              <Link href="/signup/gym" className="hover:text-white transition-colors">Register Gym</Link>
              <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
              <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
              <a href="mailto:fitpilot.saas@gmail.com" className="hover:text-white transition-colors">fitpilot.saas@gmail.com</a>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-white/5 text-center text-xs text-white/20">
            © 2026 FitPilot. All rights reserved.
          </div>
        </div>
      </footer>

    </div>
  );
}
