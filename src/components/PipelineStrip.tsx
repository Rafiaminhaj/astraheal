import { motion } from 'framer-motion'
import {
  AlertTriangle,
  Crosshair,
  Brain,
  Wrench,
  ShieldCheck,
  GitPullRequest,
  Check,
  Loader2,
} from 'lucide-react'
import type { PipelineStage, PipelineStageId } from '../types/agent'

interface PipelineStripProps {
  stages: PipelineStage[]
  errorCount: number
  isHealed: boolean
}

const STAGE_ICON: Record<PipelineStageId, React.ComponentType<{ className?: string }>> = {
  detect: AlertTriangle,
  localize: Crosshair,
  root_cause: Brain,
  synthesize: Wrench,
  verify: ShieldCheck,
  auto_pr: GitPullRequest,
}

export function PipelineStrip({ stages, errorCount, isHealed }: PipelineStripProps) {
  const doneCount = stages.filter((s) => s.status === 'done').length
  const activeIdx = stages.findIndex((s) => s.status === 'active')
  const progressPct =
    doneCount === stages.length
      ? 100
      : activeIdx >= 0
        ? ((activeIdx + 0.5) / stages.length) * 100
        : (doneCount / stages.length) * 100

  return (
    <div className="relative z-20 border-b border-white/[0.06] bg-[#080A10]/90 px-4 py-2.5 lg:px-5">
      <div className="relative mx-auto flex max-w-[1800px] items-center justify-between gap-2 overflow-x-auto pb-0.5">
        {/* Background track rail */}
        <div className="pointer-events-none absolute left-6 right-6 top-1/2 hidden h-[2px] -translate-y-1/2 rounded-full bg-white/[0.06] md:block">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-[#FF4D6D] via-[#38BDF8] to-[#10F4A0] shadow-[0_0_12px_rgba(16,244,160,0.65)]"
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>

        {stages.map((stage, idx) => {
          const Icon = STAGE_ICON[stage.id]
          const isActive = stage.status === 'active'
          const isDone = stage.status === 'done'
          const isError = stage.status === 'error'

          return (
            <div
              key={stage.id}
              className="relative z-10 flex min-w-[126px] flex-1 items-center justify-center"
            >
              <div
                className={`flex w-full max-w-[230px] items-center gap-2.5 rounded-xl border px-2.5 py-1.5 transition-all duration-300 ${
                  isActive
                    ? 'border-[#38BDF8]/50 bg-[#0B1622]/95 shadow-[0_0_24px_-6px_rgba(56,189,248,0.55)]'
                    : isDone
                      ? 'border-[#10F4A0]/30 bg-[#081712]/95'
                      : isError
                        ? 'border-[#FF4D6D]/45 bg-[#1B0B10]/95'
                        : 'border-white/[0.06] bg-[#0B0D14]/90'
                }`}
              >
                <div
                  className={`relative flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition-colors ${
                    isActive
                      ? 'bg-[#38BDF8]/20 text-[#7DD3FC]'
                      : isDone
                        ? 'bg-[#10F4A0]/18 text-[#10F4A0]'
                        : isError
                          ? 'bg-[#FF4D6D]/20 text-[#FF4D6D]'
                          : 'bg-white/[0.04] text-slate-500'
                  }`}
                >
                  {isActive ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : isDone ? (
                    <Check className="h-3.5 w-3.5 stroke-[2.6]" />
                  ) : (
                    <Icon className="h-3.5 w-3.5" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`truncate font-mono text-[10px] font-semibold uppercase tracking-wider ${
                        isActive
                          ? 'text-[#7DD3FC]'
                          : isDone
                            ? 'text-[#10F4A0]'
                            : isError
                              ? 'text-[#FF4D6D]'
                              : 'text-slate-400'
                      }`}
                    >
                      {idx + 1}. {stage.shortLabel}
                    </span>
                    {stage.durationMs !== undefined && isDone && (
                      <span className="font-mono text-[9px] text-slate-500">
                        {stage.durationMs}ms
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[10px] text-slate-500">
                    {idx === 0 && !isHealed && !isDone && !isActive
                      ? `${errorCount} failing tests`
                      : stage.detail}
                  </p>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
