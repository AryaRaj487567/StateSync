import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  GitMerge,
  History,
  Laptop,
  Layers,
  ShieldCheck,
  WifiOff,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { useAppStore } from '../stores/useAppStore';

export function LandingPage() {
  const navigate = useNavigate();
  const { demoLogin, user } = useAppStore();
  const [loadingDemo, setLoadingDemo] = useState(false);

  const handleDemo = async () => {
    setLoadingDemo(true);
    try {
      await demoLogin();
      navigate('/editor');
    } finally {
      setLoadingDemo(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100">
      {/* Subtle radial glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-[500px] w-[900px] -translate-x-1/2 rounded-full bg-blue-600/15 blur-[140px]" />
        <div className="absolute bottom-0 right-0 h-[400px] w-[600px] rounded-full bg-cyan-500/10 blur-[120px]" />
      </div>

      {/* Navbar */}
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 text-base font-extrabold text-slate-950 shadow-lg shadow-blue-500/20">
            S
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white">StateSync</span>
            <span className="ml-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
              SNH-WD-01
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <Link
              to="/editor"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 transition hover:brightness-110"
            >
              Open Workspace <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-300 transition hover:text-white"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2 text-sm font-semibold text-white transition hover:border-blue-500"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Hero */}
      <main className="relative z-10 mx-auto max-w-7xl px-6 pb-24 pt-14 lg:pt-20">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="mx-auto max-w-3xl text-center"
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1.5 text-xs font-medium text-cyan-300">
            <Zap className="h-3.5 w-3.5" />
            <span>Never Lose Your Flow — Local-First Operational State Engine</span>
          </div>

          <h1 className="bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-6xl">
            Your work. Your flow. Every device.
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
            StateSync reconstructs your working environment across devices, interruptions, and
            connectivity changes — so you can continue exactly where you left off.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => void handleDemo()}
              disabled={loadingDemo}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-blue-600/25 transition hover:brightness-110 disabled:opacity-60"
            >
              {loadingDemo ? 'Launching Demo Workspace...' : 'Launch Interactive Demo'}
              <ArrowRight className="h-4 w-4" />
            </button>

            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/70 px-6 py-3.5 text-sm font-semibold text-slate-200 transition hover:border-cyan-500/50 hover:text-white"
            >
              Create Account
            </Link>
          </div>
        </motion.div>

        {/* Architecture & Capability Grid */}
        <div className="mt-20 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Layers,
              title: '18-Category State Capture',
              desc: 'Captures active dashboard, selected widgets, unsaved drafts, scroll anchors, workflow stage, undo history, and calculations.',
            },
            {
              icon: WifiOff,
              title: 'Offline-First Mutation Queue',
              desc: 'Every interaction persists immediately to IndexedDB via Dexie.js and replays idempotently with exponential backoff on reconnect.',
            },
            {
              icon: GitMerge,
              title: 'Field-Level Conflict Resolution',
              desc: 'Disjoint concurrent edits auto-merge seamlessly. Same-field collisions preserve both versions in the Conflict Resolution Center.',
            },
            {
              icon: Laptop,
              title: 'Cross-Device Session Handoff',
              desc: 'Switch from laptop to tablet or mobile and reconstruct your exact operational context in real time via Socket.IO.',
            },
            {
              icon: History,
              title: 'Non-Destructive Time Travel',
              desc: 'Inspect revision snapshots, compare states, and restore earlier versions as new revisions without losing history.',
            },
            {
              icon: Activity,
              title: 'Live Sync Diagnostics',
              desc: 'Inspect real-time local vs. server revisions, payload sizes, sync latency, IndexedDB usage, and failure simulation.',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-2xl border border-slate-800/80 bg-[#0c1222]/80 p-6 transition hover:border-blue-500/40"
              >
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-cyan-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-white">{feat.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{feat.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-12 flex items-center justify-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span>
            End-to-end authenticated via HTTP-only JWT cookies, server-authoritative revisions, and
            zero secret leakage in synced state.
          </span>
        </div>
      </main>
    </div>
  );
}
