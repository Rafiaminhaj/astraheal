import { motion } from 'framer-motion'
import {
  Sparkles,
  Play,
  RotateCcw,
  KeyRound,
  Network,
  Share2,
  Film,
  Loader2,
} from 'lucide-react'
import type { ApiConfig, ReasoningEffort } from '../types/agent'

interface HeaderProps {
  apiConfig: ApiConfig
  isRunning: boolean
  isHealed: boolean
  onChangeEffort: (effort: ReasoningEffort) => void
  onRunHeal: () => void
  onCinemaDemo: () => void
  onReset: () => void
  onOpenApi: () => void
  onOpenArch: () => void
  onOpenLinkedIn: () => void
}

const EFFORT_OPTIONS: { value: ReasoningEffort; label: string }[] = [
  { value: 'low', label: 'low' },
  { value: 'medium', label: 'med' },
  { value: 'high', label: 'high' },
  { value: 'xhigh', label: 'xhigh' },
  { value: 'max', label: 'max' },
]

export function Header({
  apiConfig,
  isRunning,
  isHealed,
  onChangeEffort,
  onRunHeal,
  onCinemaDemo,
  onReset,
  onOpenApi,
  onOpenArch,
  onOpenLinkedIn,
}: HeaderProps) {
  return (
    <header className="relative z-30 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-[#07080D]/80 px-4 py-2.5 backdrop-blur-xl lg:px-5">
      {/* Left: Brand Identity */}
      <div className="flex items-center gap-3.5">
        <div className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#10F4A0]/30 bg-gradient-to-br from-[#10F4A0]/20 via-[#0C1518] to-[#38BDF8]/15 shadow-[0_0_24px_-6px_rgba(16,244,160,0.45)]">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
            <path
              d="M12 2.5L20 7v10l-8 4.5L4 17V7l8-4.5Z"
              stroke="#10F4A0"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M12 7.2v9.6M7.5 12h9"
              stroke="#E2FFF5"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#07080D] bg-[#10F4A0]">
            <span className="absolute inset-0 animate-ping rounded-full bg-[#10F4A0]/75" />
          </span>
        </div>

        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="font-display text-[17px] font-bold tracking-tight text-white">
              ASTRA<span className="text-[#10F4A0]">HEAL</span>
            </span>
            <span className="hidden items-center gap-1 rounded-full border border-[#38BDF8]/25 bg-[#38BDF8]/10 px-2 py-0.5 font-mono text-[10px] font-medium text-[#7DD3FC] sm:inline-flex">
              <Sparkles className="h-2.5 w-2.5" />
              {apiConfig.model}
            </span>
          </div>
          <span className="hidden text-[11px] text-slate-400 sm:block">
            Autonomous Self-Healing Codebase &amp; Bug-Fixing Agent
          </span>
        </div>
      </div>

      {/* Center: Reasoning Effort Switcher */}
      <div className="hidden items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] p-1 xl:flex">
        <span className="pl-2.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
          Reasoning
        </span>
        <div className="flex items-center gap-0.5">
          {EFFORT_OPTIONS.map((opt) => {
            const active = apiConfig.reasoningEffort === opt.value
            return (
              <button
                key={opt.value}
                onClick={() => onChangeEffort(opt.value)}
                disabled={isRunning}
                className={`relative rounded-full px-2.5 py-1 font-mono text-[11px] transition-colors ${
                  active ? 'text-[#04120C] font-semibold' : 'text-slate-400 hover:text-white'
                } disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {active && (
                  <motion.span
                    layoutId="effort-pill"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-[#10F4A0] to-[#38BDF8]"
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Right: Utility Actions + Primary Self-Heal CTA */}
      <div className="flex items-center gap-2">
        <button
          onClick={onOpenArch}
          className="hidden items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-white/20 hover:bg-white/[0.06] hover:text-white md:inline-flex"
          title="Agent Architecture"
        >
          <Network className="h-3.5 w-3.5 text-[#38BDF8]" />
          Arch
        </button>

        <button
          onClick={onOpenLinkedIn}
          className="hidden items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-[#38BDF8]/40 hover:bg-[#38BDF8]/10 hover:text-white sm:inline-flex"
          title="LinkedIn Post & Interview Kit"
        >
          <Share2 className="h-3.5 w-3.5 text-[#7DD3FC]" />
          Post Kit
        </button>

        <button
          onClick={onOpenApi}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-medium transition ${
            apiConfig.mode === 'live' && apiConfig.apiKey
              ? 'border-[#10F4A0]/40 bg-[#10F4A0]/12 text-[#10F4A0]'
              : 'border-white/[0.08] bg-white/[0.03] text-slate-300 hover:border-white/20 hover:text-white'
          }`}
          title="Configure GPT-6.3 Astra API Mode"
        >
          <KeyRound className="h-3.5 w-3.5" />
          {apiConfig.mode === 'live' && apiConfig.apiKey ? 'LIVE' : 'DEMO'}
        </button>

        <button
          onClick={onCinemaDemo}
          disabled={isRunning}
          className="hidden items-center gap-1.5 rounded-lg border border-[#FBBF24]/25 bg-[#FBBF24]/10 px-2.5 py-1.5 text-xs font-medium text-[#FCD34D] transition hover:border-[#FBBF24]/50 hover:bg-[#FBBF24]/20 disabled:cursor-not-allowed disabled:opacity-45 lg:inline-flex"
          title="Cycles through all scenarios automatically — great for LinkedIn screen recordings"
        >
          <Film className="h-3.5 w-3.5" />
          Auto-Demo
        </button>

        {isHealed && !isRunning && (
          <button
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/[0.08] hover:text-white"
            title="Reset to buggy state"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}

        <button
          onClick={onRunHeal}
          disabled={isRunning}
          className="btn-shimmer inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#10F4A0] to-[#34D399] px-3.5 py-1.5 text-xs font-bold text-[#04140D] shadow-[0_0_24px_-4px_rgba(16,244,160,0.6)] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-65"
        >
          {isRunning ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Healing…
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" />
              {isHealed ? 'Re-Run Heal' : 'Run Self-Heal'}
            </>
          )}
        </button>
      </div>
    </header>
  )
}
