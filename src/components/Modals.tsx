import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  KeyRound,
  Sparkles,
  Copy,
  Check,
  Code2,
  Network,
  Linkedin,
  AlertCircle,
  ShieldCheck,
  Cpu,
  GitPullRequest,
  Wrench,
} from 'lucide-react'
import type { ApiConfig, AstraModelId, ReasoningEffort } from '../types/agent'

function ModalShell({
  open,
  onClose,
  title,
  subtitle,
  icon,
  children,
  wide,
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle: string
  icon: React.ReactNode
  children: React.ReactNode
  wide?: boolean
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className={`glass-panel w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} overflow-hidden rounded-2xl`}
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04]">
                  {icon}
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-white">{title}</h2>
                  <p className="text-xs text-slate-400">{subtitle}</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/[0.08] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[75vh] overflow-y-auto p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function ApiModal({
  open,
  onClose,
  config,
  onSave,
}: {
  open: boolean
  onClose: () => void
  config: ApiConfig
  onSave: (next: ApiConfig) => void
}) {
  const [draft, setDraft] = useState<ApiConfig>(config)

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="GPT-6.3 Astra Engine Config"
      subtitle="Zero-key Demo Engine by default, or connect your live OpenAI API key"
      icon={<KeyRound className="h-4 w-4 text-[#10F4A0]" />}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/[0.07] bg-black/30 p-1">
          {(['demo', 'live'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setDraft({ ...draft, mode: m })}
              className={`rounded-lg py-2 font-mono text-xs font-semibold uppercase transition ${
                draft.mode === m
                  ? m === 'live'
                    ? 'bg-[#10F4A0] text-[#04140D]'
                    : 'bg-white/[0.12] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {m === 'demo' ? 'Demo Engine (Free)' : 'Live GPT-6.3 Astra'}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs text-slate-300">
            <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Model ID
            </span>
            <select
              value={draft.model}
              onChange={(e) => setDraft({ ...draft, model: e.target.value as AstraModelId })}
              className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E15] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#10F4A0]/50"
            >
              <option value="gpt-6.3-astra">gpt-6.3-astra</option>
              <option value="gpt-6.3-astra-fast">gpt-6.3-astra-fast (2×)</option>
            </select>
          </label>

          <label className="block text-xs text-slate-300">
            <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Reasoning Effort
            </span>
            <select
              value={draft.reasoningEffort}
              onChange={(e) =>
                setDraft({ ...draft, reasoningEffort: e.target.value as ReasoningEffort })
              }
              className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E15] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#10F4A0]/50"
            >
              <option value="low">low</option>
              <option value="medium">medium</option>
              <option value="high">high</option>
              <option value="xhigh">xhigh</option>
              <option value="max">max</option>
            </select>
          </label>
        </div>

        {draft.mode === 'live' && (
          <>
            <label className="block text-xs text-slate-300">
              <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-500">
                OpenAI API Key (stored only in browser localStorage)
              </span>
              <input
                type="password"
                value={draft.apiKey}
                onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
                placeholder="sk-proj-..."
                className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E15] px-3 py-2 font-mono text-xs text-white outline-none placeholder:text-slate-600 focus:border-[#10F4A0]/50"
              />
            </label>

            <label className="block text-xs text-slate-300">
              <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-500">
                API Base URL
              </span>
              <input
                type="text"
                value={draft.baseUrl}
                onChange={(e) => setDraft({ ...draft, baseUrl: e.target.value })}
                className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E15] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#10F4A0]/50"
              />
            </label>

            <div className="flex items-start gap-2 rounded-xl border border-[#FBBF24]/25 bg-[#FBBF24]/[0.07] p-3 text-[11px] text-[#FDE68A]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Your key never leaves your browser except in direct requests to your configured OpenAI endpoint. Tip: for LinkedIn live links, keep <strong>Demo Mode</strong> as default so recruiters can test instantly without an API key!
              </span>
            </div>
          </>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            onClick={onClose}
            className="rounded-lg border border-white/[0.1] px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.06]"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onSave(draft)
              onClose()
            }}
            className="rounded-lg bg-gradient-to-r from-[#10F4A0] to-[#34D399] px-4 py-2 text-xs font-bold text-[#04140D] hover:brightness-110"
          >
            Save Configuration
          </button>
        </div>
      </div>
    </ModalShell>
  )
}

export function CustomCodeModal({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean
  onClose: () => void
  onSubmit: (fileName: string, code: string, errorText: string) => void
}) {
  const [fileName, setFileName] = useState('parseConfig.ts')
  const [errorText, setErrorText] = useState('SyntaxError: Unexpected token in JSON at position 0')
  const [code, setCode] = useState(
    `export function parseUserConfig(raw: string) {
  const parsed = JSON.parse(raw)
  if (parsed.role == 'admin') {
    return { isAdmin: true, theme: parsed.theme }
  }
  return { isAdmin: false, theme: 'dark' }
}`,
  )

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      wide
      title="Heal Custom Buggy Code"
      subtitle="Paste any JS/TS snippet and stack trace to generate a live patch diff"
      icon={<Code2 className="h-4 w-4 text-[#38BDF8]" />}
    >
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="text-xs text-slate-300">
            <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-500">
              File Name
            </span>
            <input
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E15] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#38BDF8]/50"
            />
          </label>
          <label className="text-xs text-slate-300 sm:col-span-2">
            <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Error / Stack Trace
            </span>
            <input
              value={errorText}
              onChange={(e) => setErrorText(e.target.value)}
              className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E15] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#38BDF8]/50"
            />
          </label>
        </div>

        <label className="block text-xs text-slate-300">
          <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-500">
            Buggy Source Code
          </span>
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            rows={10}
            className="w-full rounded-xl border border-white/[0.1] bg-[#05070B] p-3 font-mono text-xs leading-relaxed text-slate-200 outline-none focus:border-[#10F4A0]/50"
          />
        </label>

        <div className="flex justify-end gap-2 pt-1">
          <button
            onClick={onClose}
            className="rounded-lg border border-white/[0.1] px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.06]"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              if (!code.trim()) return
              onSubmit(fileName, code, errorText)
              onClose()
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#10F4A0] to-[#34D399] px-4 py-2 text-xs font-bold text-[#04140D] hover:brightness-110"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Load &amp; Heal Snippet
          </button>
        </div>
      </div>
    </ModalShell>
  )
}

export function ArchitectureModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const steps = [
    {
      icon: AlertCircle,
      color: 'text-[#FF4D6D] border-[#FF4D6D]/30 bg-[#FF4D6D]/10',
      title: '1. Fault Ingestion & Telemetry',
      desc: 'Captures failing unit test assertions, runtime stack traces, and CWE/security probe outputs.',
    },
    {
      icon: Cpu,
      color: 'text-[#38BDF8] border-[#38BDF8]/30 bg-[#38BDF8]/10',
      title: '2. 1.05M Context Graph Localization',
      desc: 'Feeds repository dependencies into gpt-6.3-astra with configurable reasoning_effort (low → max) to isolate exact fault lines.',
    },
    {
      icon: Wrench,
      color: 'text-[#FCD34D] border-[#FBBF24]/30 bg-[#FBBF24]/10',
      title: '3. Minimal AST Patch Synthesis',
      desc: 'Generates invariant-preserving patches, computes real LCS line diffs, and builds downloadable unified .patch artifacts.',
    },
    {
      icon: ShieldCheck,
      color: 'text-[#10F4A0] border-[#10F4A0]/30 bg-[#10F4A0]/10',
      title: '4. Live Browser Test Sandbox',
      desc: 'Executes genuine JavaScript concurrency, SQLi/JWT exploit, and memory-leak assertions to prove FAIL → PASS.',
    },
    {
      icon: GitPullRequest,
      color: 'text-[#C084FC] border-[#C084FC]/30 bg-[#C084FC]/10',
      title: '5. Autonomous PR Generation',
      desc: 'Outputs ready-to-merge PR description with root cause, confidence score, blast radius, and rollback checklist.',
    },
  ]

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      wide
      title="AstraHeal System Architecture"
      subtitle="Closed-loop autonomous debugging pipeline built for GPT-6.3 Astra"
      icon={<Network className="h-4 w-4 text-[#38BDF8]" />}
    >
      {/* Visual Closed-Loop Flow Diagram */}
      <div className="mb-4 overflow-hidden rounded-xl border border-white/[0.08] bg-[#05070C] p-3">
        <div className="mb-1.5 flex items-center justify-between px-1 font-mono text-[9.5px] uppercase tracking-wider text-slate-500">
          <span>Closed-Loop Self-Healing Flow</span>
          <span className="text-[#10F4A0]">Auto-Retry on Failure</span>
        </div>
        <svg viewBox="0 0 640 128" className="w-full">
          <defs>
            <marker id="archArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#38BDF8" />
            </marker>
            <marker id="archArrowMint" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#10F4A0" />
            </marker>
            <marker id="archArrowRed" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#FF4D6D" />
            </marker>
          </defs>

          {/* Connecting Arrows */}
          <line x1="112" y1="44" x2="142" y2="44" stroke="#38BDF8" strokeWidth="1.6" markerEnd="url(#archArrow)" />
          <line x1="252" y1="44" x2="282" y2="44" stroke="#38BDF8" strokeWidth="1.6" markerEnd="url(#archArrow)" />
          <line x1="392" y1="44" x2="422" y2="44" stroke="#38BDF8" strokeWidth="1.6" markerEnd="url(#archArrow)" />
          <line x1="532" y1="44" x2="554" y2="44" stroke="#10F4A0" strokeWidth="1.6" markerEnd="url(#archArrowMint)" />

          {/* Feedback loop: if Verify fails -> retry Brain/Patch */}
          <path
            d="M 477 70 L 477 104 L 197 104 L 197 73"
            fill="none"
            stroke="#FF4D6D"
            strokeWidth="1.3"
            strokeDasharray="5 5"
            markerEnd="url(#archArrowRed)"
          />
          <rect x="275" y="94" width="128" height="18" rx="6" fill="#180A0E" stroke="#FF4D6D" strokeOpacity="0.4" strokeWidth="0.8" />
          <text x="339" y="106" textAnchor="middle" fill="#FDA4AF" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
            If test fails → re-think
          </text>

          {/* Nodes */}
          <rect x="10" y="18" width="100" height="52" rx="10" fill="#1A0B10" stroke="#FF4D6D" strokeOpacity="0.6" strokeWidth="1.3" />
          <text x="60" y="41" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="700" fontFamily="Space Grotesk, sans-serif">1. Detect</text>
          <text x="60" y="56" textAnchor="middle" fill="#FDA4AF" fontSize="8.5" fontFamily="JetBrains Mono, monospace">Crash / Tests</text>

          <rect x="145" y="18" width="105" height="52" rx="10" fill="#0B1622" stroke="#38BDF8" strokeOpacity="0.7" strokeWidth="1.3" />
          <text x="197.5" y="41" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="700" fontFamily="Space Grotesk, sans-serif">2. Astra Brain</text>
          <text x="197.5" y="56" textAnchor="middle" fill="#7DD3FC" fontSize="8.5" fontFamily="JetBrains Mono, monospace">1.05M Context</text>

          <rect x="285" y="18" width="105" height="52" rx="10" fill="#181308" stroke="#FBBF24" strokeOpacity="0.65" strokeWidth="1.3" />
          <text x="337.5" y="41" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="700" fontFamily="Space Grotesk, sans-serif">3. Patch Diff</text>
          <text x="337.5" y="56" textAnchor="middle" fill="#FCD34D" fontSize="8.5" fontFamily="JetBrains Mono, monospace">Minimal AST</text>

          <rect x="425" y="18" width="105" height="52" rx="10" fill="#081A13" stroke="#10F4A0" strokeOpacity="0.7" strokeWidth="1.3" />
          <text x="477.5" y="41" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="700" fontFamily="Space Grotesk, sans-serif">4. Sandbox</text>
          <text x="477.5" y="56" textAnchor="middle" fill="#10F4A0" fontSize="8.5" fontFamily="JetBrains Mono, monospace">FAIL → PASS</text>

          <rect x="556" y="18" width="74" height="52" rx="10" fill="#130E1F" stroke="#C084FC" strokeOpacity="0.7" strokeWidth="1.3" />
          <text x="593" y="41" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="700" fontFamily="Space Grotesk, sans-serif">5. PR</text>
          <text x="593" y="56" textAnchor="middle" fill="#D8B4FE" fontSize="8.5" fontFamily="JetBrains Mono, monospace">Mergeable</text>
        </svg>
      </div>

      <div className="space-y-2.5">
        {steps.map((s) => (
          <div
            key={s.title}
            className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3"
          >
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${s.color}`}>
              <s.icon className="h-4 w-4" />
            </div>
            <div>
              <div className="font-display text-sm font-semibold text-white">{s.title}</div>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-xl border border-[#10F4A0]/20 bg-[#10F4A0]/[0.05] p-3 text-xs text-slate-300">
        <span className="font-semibold text-[#10F4A0]">Why this stands out in interviews:</span>{' '}
        Instead of a single-shot prompt wrapper, AstraHeal implements a real{' '}
        <span className="font-mono text-white">Detect → Localize → Patch → Verify → PR</span>{' '}
        feedback loop with executable regression assertions, LCS diffing, and pluggable live/zero-key modes.
      </div>
    </ModalShell>
  )
}

const LINKEDIN_POST = `I built an autonomous Self-Healing Codebase & Bug-Fixing Agent powered by GPT-6.3 Astra 🚀

Meet AstraHeal — instead of just "chatting with code," it runs a complete closed-loop debugging pipeline:

⚡ Detects failing assertions & stack traces
🕸️ Maps blast radius across an interactive dependency graph
🧠 Streams step-by-step root-cause reasoning (low → max effort)
🔧 Synthesizes minimal patches with live LCS side-by-side diffs
✅ Executes REAL concurrency, SQLi/JWT security & memory-leak tests inside a browser sandbox
🔀 Auto-drafts a ready-to-merge Pull Request with risk & confidence scoring

Best part? Anyone can try the live demo instantly in zero-key Demo Mode — or plug in their own gpt-6.3-astra API key to heal custom buggy snippets.

Built with React 19, TypeScript, Tailwind CSS v4, Framer Motion & OpenAI GPT-6.3 Astra.

B.Tech Final Year project — open to feedback, SDE/AI Intern & Full-Time opportunities! 🙌

#AI #SoftwareEngineering #AIAgents #GPT63Astra #OpenAI #BuildInPublic #React #TypeScript #BTech #DevTools`

export function LinkedInModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(LINKEDIN_POST)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      wide
      title="LinkedIn Viral Post Kit"
      subtitle="Ready-to-post caption + 30-second screen-recording script"
      icon={<Linkedin className="h-4 w-4 text-[#38BDF8]" />}
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-[#FBBF24]/25 bg-[#FBBF24]/[0.07] p-3 text-xs text-[#FDE68A]">
          <strong>Pro tip for recording your LinkedIn reel (25–30s):</strong> Click{' '}
          <span className="font-mono font-semibold text-white">Auto-Demo</span> in the top bar while recording your screen. Switch once to the{' '}
          <span className="font-mono font-semibold text-white">Graph</span> tab, then{' '}
          <span className="font-mono font-semibold text-white">Auto-PR</span> — pure recruiter magnet!
        </div>

        <pre className="whitespace-pre-wrap rounded-xl border border-white/[0.08] bg-[#05070B] p-4 font-sans text-xs leading-relaxed text-slate-200">
          {LINKEDIN_POST}
        </pre>

        <div className="flex justify-end">
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#38BDF8] to-[#10F4A0] px-4 py-2 text-xs font-bold text-[#04140D] hover:brightness-110"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied Post Caption!' : 'Copy LinkedIn Caption'}
          </button>
        </div>
      </div>
    </ModalShell>
  )
}
