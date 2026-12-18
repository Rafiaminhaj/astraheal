import { motion } from 'framer-motion'
import { Activity, Clock, Cpu, DollarSign, ShieldCheck } from 'lucide-react'
import type { HealTelemetry } from '../types/agent'

interface TelemetryBarProps {
  telemetry: HealTelemetry
  isHealed: boolean
}

export function TelemetryBar({ telemetry, isHealed }: TelemetryBarProps) {
  const ctxPct = Math.min(100, (telemetry.tokensUsed / telemetry.contextLimit) * 100)
  const radius = 11
  const circ = 2 * Math.PI * radius
  const dashOffset = circ * (1 - telemetry.healthScore / 100)

  return (
    <footer className="relative z-20 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] bg-[#07080D]/95 px-4 py-2 font-mono text-[11px] backdrop-blur-xl lg:px-5">
      <div className="flex flex-wrap items-center gap-4 lg:gap-6">
        {/* Health Ring */}
        <div className="flex items-center gap-2">
          <div className="relative h-7 w-7">
            <svg viewBox="0 0 28 28" className="h-7 w-7 -rotate-90">
              <circle
                cx="14"
                cy="14"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="2.8"
              />
              <motion.circle
                cx="14"
                cy="14"
                r={radius}
                fill="none"
                stroke={telemetry.healthScore >= 90 ? '#10F4A0' : telemetry.healthScore >= 60 ? '#FBBF24' : '#FF4D6D'}
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray={circ}
                initial={false}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-[8px] font-bold text-white">
              {telemetry.healthScore}
            </span>
          </div>
          <div>
            <div className="text-[9.5px] uppercase tracking-wider text-slate-500">
              Code Health
            </div>
            <div className={`font-semibold ${isHealed ? 'text-[#10F4A0]' : 'text-[#FDA4AF]'}`}>
              {isHealed ? 'Optimal' : 'Degraded'}
            </div>
          </div>
        </div>

        {/* MTTH */}
        <div className="flex items-center gap-2">
          <Clock className="h-3.5 w-3.5 text-[#38BDF8]" />
          <div>
            <div className="text-[9.5px] uppercase tracking-wider text-slate-500">MTTH</div>
            <div className="font-semibold text-white">
              {telemetry.mtthMs !== null ? `${(telemetry.mtthMs / 1000).toFixed(2)}s` : '—'}
            </div>
          </div>
        </div>

        {/* Tests */}
        <div className="flex items-center gap-2">
          <ShieldCheck
            className={`h-3.5 w-3.5 ${
              telemetry.testsTotal > 0 && telemetry.testsPassed === telemetry.testsTotal
                ? 'text-[#10F4A0]'
                : 'text-[#FF4D6D]'
            }`}
          />
          <div>
            <div className="text-[9.5px] uppercase tracking-wider text-slate-500">Tests</div>
            <div className="font-semibold text-white">
              {telemetry.testsPassed}/{telemetry.testsTotal} passing
            </div>
          </div>
        </div>

        {/* Coverage Delta */}
        <div className="hidden items-center gap-2 sm:flex">
          <Activity className="h-3.5 w-3.5 text-[#C084FC]" />
          <div>
            <div className="text-[9.5px] uppercase tracking-wider text-slate-500">
              Confidence
            </div>
            <div className="font-semibold text-white">
              {telemetry.confidence > 0 ? `${telemetry.confidence.toFixed(1)}%` : '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Right: Context Window Meter & Cost */}
      <div className="flex items-center gap-5">
        <div className="hidden items-center gap-2.5 md:flex">
          <Cpu className="h-3.5 w-3.5 text-[#7DD3FC]" />
          <div className="w-40">
            <div className="flex justify-between text-[9.5px] text-slate-400">
              <span>CTX</span>
              <span>
                {(telemetry.tokensUsed / 1000).toFixed(0)}k / 1.05M
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] to-[#10F4A0]"
                initial={false}
                animate={{ width: `${ctxPct}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <DollarSign className="h-3.5 w-3.5 text-[#FCD34D]" />
          <div>
            <div className="text-[9.5px] uppercase tracking-wider text-slate-500">Est. Cost</div>
            <div className="font-semibold text-[#FCD34D]">
              ${telemetry.estimatedCostUsd.toFixed(4)}
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
