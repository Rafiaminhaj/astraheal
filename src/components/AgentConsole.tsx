import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Brain,
  Terminal,
  GitPullRequest,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  ShieldCheck,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react'
import type {
  PullRequestSummary,
  TerminalLine,
  TestCaseResult,
  ThoughtStep,
} from '../types/agent'

type ConsoleTab = 'thoughts' | 'terminal' | 'pr'

interface AgentConsoleProps {
  activeTab: ConsoleTab
  onChangeTab: (tab: ConsoleTab) => void
  thoughts: ThoughtStep[]
  terminalLines: TerminalLine[]
  testResults: TestCaseResult[]
  pullRequest: PullRequestSummary
  isRunning: boolean
  isHealed: boolean
  repoName: string
}

export function AgentConsole({
  activeTab,
  onChangeTab,
  thoughts,
  terminalLines,
  testResults,
  pullRequest,
  isRunning,
  isHealed,
  repoName,
}: AgentConsoleProps) {
  const [copiedPr, setCopiedPr] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [thoughts.length, terminalLines.length, activeTab])

  const handleCopyPrMarkdown = async () => {
    const md = `## ${pullRequest.title}

**Branch:** \`${pullRequest.branch}\`
**Severity:** ${pullRequest.severity} | **Confidence:** ${pullRequest.confidence}% | **Regression Risk:** ${pullRequest.regressionRisk}

### Root Cause
${pullRequest.rootCause}

### Fix Strategy
${pullRequest.fixStrategy}

### Verification
${pullRequest.verificationNotes.map((n) => `- [x] ${n}`).join('\n')}

---
*Autonomously synthesized & verified by **AstraHeal** (powered by \`gpt-6.3-astra\`)*`
    await navigator.clipboard.writeText(md)
    setCopiedPr(true)
    setTimeout(() => setCopiedPr(false), 1800)
  }

  return (
    <aside className="flex h-full min-h-0 flex-col border-l border-white/[0.06] bg-[#080A10]/80">
      {/* Tab Header */}
      <div className="flex items-center justify-between border-b border-white/[0.06] px-2.5 py-2">
        <div className="flex w-full items-center gap-1 rounded-lg border border-white/[0.06] bg-white/[0.02] p-0.5">
          {(
            [
              { id: 'thoughts', label: 'Thought Trace', icon: Brain, badge: thoughts.length || undefined },
              { id: 'terminal', label: 'Sandbox', icon: Terminal, badge: testResults.length || undefined },
              { id: 'pr', label: 'Auto-PR', icon: GitPullRequest, badge: isHealed ? '1' : undefined },
            ] as const
          ).map(({ id, label, icon: Icon, badge }) => {
            const active = activeTab === id
            return (
              <button
                key={id}
                onClick={() => onChangeTab(id)}
                className={`relative flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-medium transition ${
                  active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="console-tab-bg"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                    className="absolute inset-0 rounded-md bg-white/[0.09]"
                  />
                )}
                <Icon
                  className={`relative z-10 h-3.5 w-3.5 ${
                    id === 'pr' && isHealed ? 'text-[#10F4A0]' : ''
                  }`}
                />
                <span className="relative z-10 truncate">{label}</span>
                {badge && (
                  <span
                    className={`relative z-10 rounded-full px-1.5 py-0.5 font-mono text-[9px] leading-none ${
                      id === 'pr' && isHealed
                        ? 'bg-[#10F4A0]/20 text-[#10F4A0]'
                        : 'bg-white/[0.08] text-slate-300'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Body */}
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto p-3">
        <AnimatePresence mode="wait">
          {activeTab === 'thoughts' && (
            <motion.div
              key="thoughts"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex flex-col gap-2.5"
            >
              {thoughts.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.1] bg-white/[0.015] px-5 py-12 text-center">
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#38BDF8]/25 bg-[#38BDF8]/10">
                    <Sparkles className="h-5 w-5 text-[#7DD3FC]" />
                  </div>
                  <p className="font-display text-sm font-semibold text-white">
                    Agent Standing By
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Click <span className="font-semibold text-[#10F4A0]">Run Self-Heal</span> to watch GPT-6.3 Astra localize, hypothesize, synthesize a patch, and verify tests live.
                  </p>
                </div>
              ) : (
                thoughts.map((step, i) => (
                  <motion.div
                    key={step.id}
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.28 }}
                    className={`rounded-xl border p-3 ${
                      step.kind === 'verification'
                        ? 'border-[#10F4A0]/25 bg-[#081511]/80'
                        : step.kind === 'patch'
                          ? 'border-[#FBBF24]/25 bg-[#171309]/80'
                          : 'border-white/[0.07] bg-white/[0.025]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-md px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider ${
                          step.kind === 'verification'
                            ? 'bg-[#10F4A0]/15 text-[#10F4A0]'
                            : step.kind === 'patch'
                              ? 'bg-[#FBBF24]/15 text-[#FCD34D]'
                              : step.kind === 'hypothesis'
                                ? 'bg-[#C084FC]/15 text-[#D8B4FE]'
                                : 'bg-[#38BDF8]/15 text-[#7DD3FC]'
                        }`}
                      >
                        {i + 1}. {step.stage.replace('_', ' ')}
                      </span>
                      <span className="font-mono text-[9.5px] text-slate-500">
                        {step.tokens.toLocaleString()} tok · {Math.round(step.confidence * 100)}%
                      </span>
                    </div>

                    <p className="mt-1.5 text-[12px] font-semibold text-white">
                      {step.title}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                      {step.body}
                    </p>

                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/[0.06]">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${step.confidence * 100}%` }}
                        transition={{ duration: 0.5 }}
                        className={`h-full rounded-full ${
                          step.kind === 'verification'
                            ? 'bg-[#10F4A0]'
                            : step.kind === 'patch'
                              ? 'bg-[#FBBF24]'
                              : 'bg-[#38BDF8]'
                        }`}
                      />
                    </div>
                  </motion.div>
                ))
              )}

              {isRunning && (
                <div className="flex items-center gap-2 rounded-xl border border-[#38BDF8]/25 bg-[#0A1622]/70 px-3 py-2 font-mono text-[10.5px] text-[#7DD3FC]">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[#38BDF8]" />
                  Reasoning with gpt-6.3-astra
                  <span className="caret-blink">▍</span>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'terminal' && (
            <motion.div
              key="terminal"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex flex-col gap-3"
            >
              {/* Live Unit Test Cards */}
              {testResults.length > 0 && (
                <div className="rounded-xl border border-white/[0.07] bg-[#0B0E15] p-2.5">
                  <div className="mb-2 flex items-center justify-between px-1">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Live JS Sandbox Assertions
                    </span>
                    <span
                      className={`font-mono text-[10px] font-semibold ${
                        testResults.every((t) => t.status === 'pass')
                          ? 'text-[#10F4A0]'
                          : 'text-[#FF4D6D]'
                      }`}
                    >
                      {testResults.filter((t) => t.status === 'pass').length}/{testResults.length} passed
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {testResults.map((t) => (
                      <div
                        key={t.id}
                        className={`rounded-lg border px-2.5 py-1.5 ${
                          t.status === 'pass'
                            ? 'border-[#10F4A0]/20 bg-[#10F4A0]/[0.05]'
                            : 'border-[#FF4D6D]/25 bg-[#FF4D6D]/[0.06]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-1.5">
                            {t.status === 'pass' ? (
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10F4A0]" />
                            ) : (
                              <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF4D6D]" />
                            )}
                            <span className="font-mono text-[10.5px] leading-snug text-slate-200">
                              {t.name}
                            </span>
                          </div>
                          <span className="shrink-0 font-mono text-[9.5px] text-slate-500">
                            {t.durationMs}ms
                          </span>
                        </div>
                        {t.errorMessage && (
                          <p className="mt-1 pl-5 font-mono text-[9.5px] text-[#FDA4AF]">
                            ↳ {t.errorMessage}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Terminal Stream */}
              <div className="rounded-xl border border-white/[0.07] bg-[#040508] p-3 font-mono text-[10.5px] leading-[1.65]">
                {terminalLines.length === 0 ? (
                  <p className="text-slate-500">$ awaiting test harness run…</p>
                ) : (
                  terminalLines.map((line) => (
                    <div
                      key={line.id}
                      className={
                        line.kind === 'cmd'
                          ? 'text-white font-semibold'
                          : line.kind === 'error'
                            ? 'text-[#FF4D6D]'
                            : line.kind === 'warn'
                              ? 'text-[#FCD34D]'
                              : line.kind === 'success'
                                ? 'text-[#10F4A0]'
                                : line.kind === 'diff-add'
                                  ? 'text-[#6EE7B7]'
                                  : line.kind === 'diff-del'
                                    ? 'text-[#FDA4AF]'
                                    : line.kind === 'dim'
                                      ? 'text-slate-600'
                                      : 'text-slate-300'
                      }
                    >
                      {line.text}
                    </div>
                  ))
                )}
                {isRunning && <span className="caret-blink text-[#10F4A0]">▍</span>}
              </div>
            </motion.div>
          )}

          {activeTab === 'pr' && (
            <motion.div
              key="pr"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex flex-col gap-3"
            >
              <div
                className={`rounded-2xl border p-3.5 ${
                  isHealed
                    ? 'border-[#10F4A0]/35 bg-gradient-to-b from-[#0A1A14]/95 to-[#090D12]'
                    : 'border-white/[0.08] bg-white/[0.02]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold ${
                      isHealed
                        ? 'bg-[#10F4A0]/18 text-[#10F4A0]'
                        : 'bg-white/[0.08] text-slate-400'
                    }`}
                  >
                    <GitPullRequest className="h-3 w-3" />
                    {isHealed ? 'READY TO MERGE' : 'DRAFT PREVIEW'}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">{repoName}</span>
                </div>

                <h3 className="mt-2.5 font-display text-[14px] font-bold leading-snug text-white">
                  {pullRequest.title}
                </h3>

                <p className="mt-1 truncate font-mono text-[10px] text-[#7DD3FC]">
                  {pullRequest.branch} → main
                </p>

                {/* Metrics Strip */}
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div className="rounded-lg border border-white/[0.06] bg-black/30 p-2 text-center">
                    <div className="font-mono text-[13px] font-bold text-[#10F4A0]">
                      {pullRequest.confidence}%
                    </div>
                    <div className="text-[9.5px] text-slate-500">Confidence</div>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-black/30 p-2 text-center">
                    <div className="font-mono text-[13px] font-bold text-[#38BDF8]">
                      {pullRequest.riskScore}/100
                    </div>
                    <div className="text-[9.5px] text-slate-500">Blast Risk</div>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-black/30 p-2 text-center">
                    <div className="font-mono text-[13px] font-bold text-white">
                      {pullRequest.regressionRisk}
                    </div>
                    <div className="text-[9.5px] text-slate-500">Regression</div>
                  </div>
                </div>

                <div className="mt-3 space-y-2.5 border-t border-white/[0.06] pt-3 text-[11px]">
                  <div>
                    <div className="font-mono text-[9.5px] uppercase tracking-wider text-slate-500">
                      Root Cause
                    </div>
                    <p className="mt-0.5 leading-relaxed text-slate-300">
                      {pullRequest.rootCause}
                    </p>
                  </div>

                  <div>
                    <div className="font-mono text-[9.5px] uppercase tracking-wider text-slate-500">
                      Fix Strategy
                    </div>
                    <p className="mt-0.5 leading-relaxed text-slate-300">
                      {pullRequest.fixStrategy}
                    </p>
                  </div>

                  <div>
                    <div className="mb-1 font-mono text-[9.5px] uppercase tracking-wider text-slate-500">
                      Verification Checklist
                    </div>
                    <ul className="space-y-1">
                      {pullRequest.verificationNotes.map((note, idx) => (
                        <li key={idx} className="flex items-start gap-1.5 text-slate-300">
                          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10F4A0]" />
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-3.5 flex gap-2">
                  <button
                    onClick={handleCopyPrMarkdown}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-[#10F4A0] to-[#34D399] px-3 py-2 text-xs font-bold text-[#04140D] transition hover:brightness-110"
                  >
                    {copiedPr ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedPr ? 'Copied PR Markdown!' : 'Copy PR Markdown'}
                  </button>
                  <button
                    onClick={handleCopyPrMarkdown}
                    className="inline-flex items-center justify-center rounded-lg border border-white/[0.12] bg-white/[0.04] px-2.5 py-2 text-slate-300 transition hover:text-white"
                    title="Copy commit message"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-2.5 font-mono text-[10px] text-slate-400">
                <span className="text-slate-500">commit: </span>
                <span className="text-slate-200">{pullRequest.commitMessage}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </aside>
  )
}
