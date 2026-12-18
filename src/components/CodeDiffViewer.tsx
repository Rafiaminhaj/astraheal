import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Columns2,
  AlignLeft,
  Network,
  Copy,
  Check,
  Download,
  ShieldCheck,
  AlertCircle,
  Sparkles,
} from 'lucide-react'
import type { BugScenario, CodeFile, TestCaseResult } from '../types/agent'
import { buildUnifiedPatch, computeLineDiff, countDiffStats, toSideBySide } from '../lib/diff'
import { DependencyGraph } from './DependencyGraph'

type ViewTab = 'split' | 'unified' | 'graph'

interface CodeDiffViewerProps {
  scenario: BugScenario
  file: CodeFile
  isHealed: boolean
  isPatching: boolean
  showScanPulse: boolean
  testResults: TestCaseResult[]
  onSelectFile: (path: string) => void
}

const KEYWORDS = new Set([
  'import', 'export', 'from', 'const', 'let', 'var', 'function', 'async', 'await',
  'return', 'if', 'else', 'try', 'catch', 'finally', 'throw', 'new', 'class',
  'interface', 'type', 'for', 'of', 'in', 'typeof', 'true', 'false', 'null', 'undefined',
])

/**
 * Lightweight zero-dependency syntax tokenizer for TypeScript / JS diffs.
 */
function highlightLine(text: string): React.ReactNode {
  if (!text) return ' '
  const trimmed = text.trimStart()
  if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) {
    return <span className="text-slate-500 italic">{text}</span>
  }

  const tokens = text.split(/(\s+|'[^']*'|`[^`]*`|"[^"]*"|[(){}\[\].,;:<>!=+\-*/?&|]+)/g)
  return tokens.map((tok, i) => {
    if (!tok) return null
    if (
      (tok.startsWith("'") && tok.endsWith("'")) ||
      (tok.startsWith('"') && tok.endsWith('"')) ||
      (tok.startsWith('`') && tok.endsWith('`'))
    ) {
      return (
        <span key={i} className="text-[#86EFAC]">
          {tok}
        </span>
      )
    }
    if (KEYWORDS.has(tok)) {
      return (
        <span key={i} className="text-[#C084FC]">
          {tok}
        </span>
      )
    }
    if (/^\d+$/.test(tok)) {
      return (
        <span key={i} className="text-[#FCD34D]">
          {tok}
        </span>
      )
    }
    if (/^[A-Z][A-Za-z0-9_]*$/.test(tok)) {
      return (
        <span key={i} className="text-[#7DD3FC]">
          {tok}
        </span>
      )
    }
    return <span key={i}>{tok}</span>
  })
}

export function CodeDiffViewer({
  scenario,
  file,
  isHealed,
  isPatching,
  showScanPulse,
  testResults,
  onSelectFile,
}: CodeDiffViewerProps) {
  const [view, setView] = useState<ViewTab>('split')
  const [copied, setCopied] = useState(false)

  const diff = useMemo(() => computeLineDiff(file.buggyCode, file.fixedCode), [file.buggyCode, file.fixedCode])
  const sideBySide = useMemo(() => toSideBySide(diff), [diff])
  const stats = useMemo(() => countDiffStats(diff), [diff])

  const passedCount = testResults.filter((t) => t.status === 'pass').length
  const failedCount = testResults.filter((t) => t.status === 'fail').length

  const handleCopyPatch = async () => {
    const patch = buildUnifiedPatch(file.path, diff)
    await navigator.clipboard.writeText(patch)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const handleDownloadPatch = () => {
    const patch = buildUnifiedPatch(file.path, diff)
    const blob = new Blob([patch], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${scenario.slug}-${file.name}.patch`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="relative flex h-full min-h-0 flex-col overflow-hidden bg-[#06080D]">
      {/* Viewer Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] bg-[#0A0C13]/90 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 py-1">
            <span
              className={`h-2 w-2 rounded-full ${
                isHealed ? 'bg-[#10F4A0] shadow-[0_0_8px_#10F4A0]' : 'bg-[#FF4D6D] shadow-[0_0_8px_#FF4D6D]'
              }`}
            />
            <span className="truncate font-mono text-[11px] font-medium text-slate-200">
              {file.path}
            </span>
          </div>

          <div className="hidden items-center gap-1.5 font-mono text-[10.5px] sm:flex">
            <span className="rounded bg-[#10F4A0]/12 px-1.5 py-0.5 text-[#10F4A0]">
              +{stats.insertions}
            </span>
            <span className="rounded bg-[#FF4D6D]/12 px-1.5 py-0.5 text-[#FF4D6D]">
              -{stats.deletions}
            </span>
          </div>

          {testResults.length > 0 && (
            <div
              className={`hidden items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold lg:inline-flex ${
                failedCount === 0
                  ? 'border-[#10F4A0]/30 bg-[#10F4A0]/10 text-[#10F4A0]'
                  : 'border-[#FF4D6D]/30 bg-[#FF4D6D]/10 text-[#FF4D6D]'
              }`}
            >
              {failedCount === 0 ? (
                <>
                  <ShieldCheck className="h-3 w-3" />
                  {passedCount}/{testResults.length} PASS
                </>
              ) : (
                <>
                  <AlertCircle className="h-3 w-3" />
                  {failedCount} FAIL · {passedCount} PASS
                </>
              )}
            </div>
          )}
        </div>

        {/* View Switcher & Patch Actions */}
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-white/[0.08] bg-white/[0.025] p-0.5">
            {(
              [
                { id: 'split', label: 'Split', icon: Columns2 },
                { id: 'unified', label: 'Unified', icon: AlignLeft },
                { id: 'graph', label: 'Graph', icon: Network },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = view === id
              return (
                <button
                  key={id}
                  onClick={() => setView(id)}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition ${
                    active
                      ? 'bg-white/[0.1] text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              )
            })}
          </div>

          <button
            onClick={handleCopyPatch}
            className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2 py-1 font-mono text-[10.5px] text-slate-300 transition hover:border-white/20 hover:text-white"
            title="Copy unified diff"
          >
            {copied ? <Check className="h-3 w-3 text-[#10F4A0]" /> : <Copy className="h-3 w-3" />}
            <span className="hidden md:inline">{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            onClick={handleDownloadPatch}
            className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2 py-1 font-mono text-[10.5px] text-slate-300 transition hover:border-[#10F4A0]/35 hover:text-[#10F4A0]"
            title="Download .patch file"
          >
            <Download className="h-3 w-3" />
            <span className="hidden md:inline">.diff</span>
          </button>
        </div>
      </div>

      {/* Sub-banner summarizing what the patch fixes */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.04] bg-[#0B0E16]/70 px-3 py-1.5 text-[11px]">
        <div className="flex min-w-0 items-center gap-2 text-slate-400">
          <Sparkles className="h-3 w-3 shrink-0 text-[#38BDF8]" />
          <span className="truncate">{file.summary}</span>
        </div>
        <span
          className={`shrink-0 font-mono text-[10px] font-semibold uppercase tracking-wider ${
            isPatching
              ? 'text-[#FBBF24]'
              : isHealed
                ? 'text-[#10F4A0]'
                : 'text-slate-500'
          }`}
        >
          {isPatching
            ? 'Synthesizing AST patch…'
            : isHealed
              ? 'Patch Verified & Applied'
              : 'Preview Mode · Awaiting Heal'}
        </span>
      </div>

      {/* Main Content Area */}
      <div className="relative min-h-0 flex-1 overflow-auto">
        {/* Laser healing scan animation */}
        <AnimatePresence>
          {showScanPulse && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
            >
              <div className="animate-heal-scan h-24 w-full bg-gradient-to-b from-transparent via-[#10F4A0]/25 to-transparent shadow-[0_0_40px_rgba(16,244,160,0.45)]" />
            </motion.div>
          )}
        </AnimatePresence>

        {view === 'graph' ? (
          <DependencyGraph
            scenario={scenario}
            isHealed={isHealed}
            isPatching={isPatching}
            onSelectFile={(path) => {
              onSelectFile(path)
              setView('split')
            }}
          />
        ) : view === 'split' ? (
          <div className="grid min-w-[680px] grid-cols-2 divide-x divide-white/[0.06] font-mono text-[11.5px] leading-[1.65]">
            {/* Column Headers */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/[0.06] bg-[#0B0C13]/95 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#FF4D6D] backdrop-blur">
              <span>Before · Buggy Source</span>
              <span className="text-slate-500">HEAD</span>
            </div>
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/[0.06] bg-[#091210]/95 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#10F4A0] backdrop-blur">
              <span>After · AstraHeal Patch</span>
              <span className="text-slate-400">
                {isHealed ? 'VERIFIED' : 'CANDIDATE'}
              </span>
            </div>

            {sideBySide.map((row, idx) => (
              <div key={idx} className="contents">
                {/* Left cell */}
                <div
                  className={`flex min-w-0 items-start px-2 ${
                    row.left?.type === 'remove'
                      ? 'bg-[#FF4D6D]/[0.11] text-[#FECDD3]'
                      : row.left?.type === 'empty'
                        ? 'bg-white/[0.015]'
                        : 'text-slate-300'
                  }`}
                >
                  <span className="w-8 shrink-0 select-none pr-2 text-right text-[10px] text-slate-600">
                    {row.left?.type === 'empty' ? '' : row.left?.lineNum}
                  </span>
                  <span className="w-4 shrink-0 select-none text-center text-[#FF4D6D]">
                    {row.left?.type === 'remove' ? '−' : ''}
                  </span>
                  <pre className="min-w-0 flex-1 overflow-x-auto whitespace-pre">
                    {row.left?.type === 'empty' ? ' ' : highlightLine(row.left?.content ?? '')}
                  </pre>
                </div>

                {/* Right cell */}
                <div
                  className={`flex min-w-0 items-start px-2 transition-colors duration-500 ${
                    row.right?.type === 'add'
                      ? isHealed
                        ? 'bg-[#10F4A0]/[0.13] text-[#D1FAE5]'
                        : 'bg-[#38BDF8]/[0.07] text-slate-200'
                      : row.right?.type === 'empty'
                        ? 'bg-white/[0.015]'
                        : 'text-slate-300'
                  }`}
                >
                  <span className="w-8 shrink-0 select-none pr-2 text-right text-[10px] text-slate-600">
                    {row.right?.type === 'empty' ? '' : row.right?.lineNum}
                  </span>
                  <span
                    className={`w-4 shrink-0 select-none text-center ${
                      isHealed ? 'text-[#10F4A0]' : 'text-[#38BDF8]'
                    }`}
                  >
                    {row.right?.type === 'add' ? '+' : ''}
                  </span>
                  <pre className="min-w-0 flex-1 overflow-x-auto whitespace-pre">
                    {row.right?.type === 'empty' ? ' ' : highlightLine(row.right?.content ?? '')}
                  </pre>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="font-mono text-[11.5px] leading-[1.68]">
            {diff.map((line, idx) => (
              <div
                key={idx}
                className={`flex items-start px-3 ${
                  line.type === 'add'
                    ? isHealed
                      ? 'bg-[#10F4A0]/[0.12] text-[#D1FAE5]'
                      : 'bg-[#38BDF8]/[0.08] text-slate-100'
                    : line.type === 'remove'
                      ? 'bg-[#FF4D6D]/[0.11] text-[#FECDD3]'
                      : 'text-slate-300'
                }`}
              >
                <span className="w-8 shrink-0 select-none pr-2 text-right text-[10px] text-slate-600">
                  {line.oldLine ?? ''}
                </span>
                <span className="w-8 shrink-0 select-none pr-2 text-right text-[10px] text-slate-600">
                  {line.newLine ?? ''}
                </span>
                <span
                  className={`w-4 shrink-0 select-none text-center font-bold ${
                    line.type === 'add'
                      ? isHealed
                        ? 'text-[#10F4A0]'
                        : 'text-[#38BDF8]'
                      : line.type === 'remove'
                        ? 'text-[#FF4D6D]'
                        : 'text-transparent'
                  }`}
                >
                  {line.type === 'add' ? '+' : line.type === 'remove' ? '−' : ' '}
                </span>
                <pre className="min-w-0 flex-1 overflow-x-auto whitespace-pre">
                  {highlightLine(line.content)}
                </pre>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
