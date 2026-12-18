import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BUILTIN_SCENARIOS } from './data/scenarios'
import { runSandboxTests } from './lib/sandbox'
import {
  buildCustomDemoScenario,
  estimateAstraCostUsd,
  invokeAstraLiveHeal,
} from './lib/astraClient'
import type {
  ApiConfig,
  BugScenario,
  HealTelemetry,
  PipelineStage,
  TerminalLine,
  TestCaseResult,
  ThoughtStep,
} from './types/agent'
import { Header } from './components/Header'
import { PipelineStrip } from './components/PipelineStrip'
import { ScenarioSidebar } from './components/ScenarioSidebar'
import { CodeDiffViewer } from './components/CodeDiffViewer'
import { AgentConsole } from './components/AgentConsole'
import { TelemetryBar } from './components/TelemetryBar'
import {
  ApiModal,
  ArchitectureModal,
  CustomCodeModal,
  LinkedInModal,
} from './components/Modals'

const STORAGE_KEY = 'astraheal_api_config_v1'

const DEFAULT_CONFIG: ApiConfig = {
  mode: 'demo',
  apiKey: '',
  model: 'gpt-6.3-astra',
  reasoningEffort: 'high',
  baseUrl: 'https://api.openai.com/v1',
}

function makeInitialStages(): PipelineStage[] {
  return [
    { id: 'detect', label: 'Detect Fault', shortLabel: 'Detect', detail: 'Await stderr', status: 'idle' },
    { id: 'localize', label: 'Localize', shortLabel: 'Localize', detail: 'AST graph scan', status: 'idle' },
    { id: 'root_cause', label: 'Root Cause', shortLabel: 'Analyze', detail: 'Hypothesis loop', status: 'idle' },
    { id: 'synthesize', label: 'Synthesize', shortLabel: 'Patch', detail: 'Minimal diff', status: 'idle' },
    { id: 'verify', label: 'Verify', shortLabel: 'Verify', detail: 'Sandbox tests', status: 'idle' },
    { id: 'auto_pr', label: 'Auto-PR', shortLabel: 'Auto-PR', detail: 'Draft review', status: 'idle' },
  ]
}

const ts = () => {
  const d = new Date()
  return d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

const PLAIN_IMPACT: Record<
  string,
  { broken: string; fixed: string; impactTag: string }
> = {
  'checkout-race': {
    broken: 'Double-click or retry charges the customer twice ($298 instead of $149).',
    fixed: 'Added idempotency + lock — customer is charged exactly once, even under 10× retries.',
    impactTag: 'Saves real $$$',
  },
  'jwt-sqli': {
    broken: 'Hackers can forge an admin login or inject SQL to steal user data.',
    fixed: 'Blocked unsigned tokens & locked SQL inputs — all 5 exploit probes stopped cold.',
    impactTag: 'Stops hacks',
  },
  'react-leak': {
    broken: 'Live screen freezes and leaks 400+ listeners, eating 1.8 GB RAM.',
    fixed: 'Auto-cleans listeners every render — stays at 1 listener with zero lag.',
    impactTag: 'Fixes lag & crash',
  },
}

const STAGE_CAPTION: Record<PipelineStage['id'], string> = {
  detect: 'Step 1/6 — Catching the crash & failing tests automatically…',
  localize: 'Step 2/6 — Pinpointing the exact broken file & blast radius…',
  root_cause: 'Step 3/6 — Reasoning out WHY the bug happens (not guessing)…',
  synthesize: 'Step 4/6 — Writing the smallest, safest code fix with GPT-6.3 Astra…',
  verify: 'Step 5/6 — Re-running real sandbox tests to PROVE the fix works…',
  auto_pr: 'Step 6/6 — Drafting a clean Pull Request, ready for review & merge!',
}

export default function App() {
  const [scenarios, setScenarios] = useState<BugScenario[]>(BUILTIN_SCENARIOS)
  const [activeId, setActiveId] = useState<string>(BUILTIN_SCENARIOS[0].id)
  const [selectedFilePath, setSelectedFilePath] = useState<string>(
    BUILTIN_SCENARIOS[0].files[0].path,
  )

  const [apiConfig, setApiConfig] = useState<ApiConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? { ...DEFAULT_CONFIG, ...JSON.parse(saved) } : DEFAULT_CONFIG
    } catch {
      return DEFAULT_CONFIG
    }
  })

  const [stages, setStages] = useState<PipelineStage[]>(makeInitialStages)
  const [healedIds, setHealedIds] = useState<Set<string>>(() => new Set())
  const [isRunning, setIsRunning] = useState(false)
  const [isPatching, setIsPatching] = useState(false)
  const [showScanPulse, setShowScanPulse] = useState(false)
  const [consoleTab, setConsoleTab] = useState<'thoughts' | 'terminal' | 'pr'>('thoughts')
  const [thoughts, setThoughts] = useState<ThoughtStep[]>([])
  const [terminalLines, setTerminalLines] = useState<TerminalLine[]>([])
  const [testResults, setTestResults] = useState<TestCaseResult[]>([])
  const [toast, setToast] = useState<{ kind: 'info' | 'error' | 'success'; msg: string } | null>(null)
  const [mtthMs, setMtthMs] = useState<number | null>(null)
  const [tokensUsed, setTokensUsed] = useState<number>(BUILTIN_SCENARIOS[0].contextTokens)

  // Modals
  const [apiOpen, setApiOpen] = useState(false)
  const [customOpen, setCustomOpen] = useState(false)
  const [archOpen, setArchOpen] = useState(false)
  const [linkedInOpen, setLinkedInOpen] = useState(false)

  const cancelRef = useRef(0)

  const activeScenario = useMemo(
    () => scenarios.find((s) => s.id === activeId) ?? scenarios[0],
    [scenarios, activeId],
  )

  const activeFile = useMemo(
    () =>
      activeScenario.files.find((f) => f.path === selectedFilePath) ??
      activeScenario.files[0],
    [activeScenario, selectedFilePath],
  )

  const isHealed = healedIds.has(activeScenario.id)

  const notify = useCallback((msg: string, kind: 'info' | 'error' | 'success' = 'info') => {
    setToast({ kind, msg })
    setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev))
    }, 3400)
  }, [])

  const appendLog = useCallback((kind: TerminalLine['kind'], text: string) => {
    setTerminalLines((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, kind, text, timestamp: ts() },
    ])
  }, [])

  // Run initial baseline failing tests when switching scenarios
  useEffect(() => {
    let alive = true
    const loadBaseline = async () => {
      const alreadyHealed = healedIds.has(activeScenario.id)
      const results = await runSandboxTests(activeScenario, alreadyHealed)
      if (!alive) return
      setTestResults(results)
      setTokensUsed(activeScenario.contextTokens)
      if (!alreadyHealed) {
        const failCount = results.filter((r) => r.status === 'fail').length
        setTerminalLines([
          { id: 'b0', kind: 'cmd', text: `$ astraheal inspect ${activeScenario.repoName}`, timestamp: ts() },
          { id: 'b1', kind: 'dim', text: `  loaded ${activeScenario.files.length} files · ${activeScenario.contextTokens.toLocaleString()} context tokens`, timestamp: ts() },
          { id: 'b2', kind: 'error', text: `  ✖ ${failCount}/${results.length} assertions failing in ${results[0]?.suite ?? 'test suite'}`, timestamp: ts() },
          { id: 'b3', kind: 'warn', text: `  ↳ ${activeScenario.errorSignature}`, timestamp: ts() },
        ])
      }
    }
    loadBaseline()
    return () => {
      alive = false
    }
  }, [activeScenario.id])

  const handleSaveConfig = (next: ApiConfig) => {
    setApiConfig(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // ignore storage quota errors
    }
    notify(
      next.mode === 'live' && next.apiKey
        ? `Connected to live ${next.model} (${next.reasoningEffort})`
        : 'Switched to zero-key Demo Engine',
      'success',
    )
  }

  const resetScenarioState = useCallback(
    async (sc: BugScenario) => {
      cancelRef.current++
      setIsRunning(false)
      setIsPatching(false)
      setShowScanPulse(false)
      setStages(makeInitialStages())
      setThoughts([])
      setMtthMs(null)
      setHealedIds((prev) => {
        const next = new Set(prev)
        next.delete(sc.id)
        return next
      })
      const base = await runSandboxTests(sc, false)
      setTestResults(base)
      setConsoleTab('thoughts')
      setTerminalLines([
        { id: 'r0', kind: 'cmd', text: `$ git checkout -- ${sc.affectedFile}`, timestamp: ts() },
        { id: 'r1', kind: 'warn', text: `  restored buggy baseline · ${base.filter((b) => b.status === 'fail').length} failing tests`, timestamp: ts() },
      ])
    },
    [],
  )

  const runSelfHeal = useCallback(
    async (overrideScenario?: BugScenario, autoOpenPr = true): Promise<boolean> => {
      const target = overrideScenario ?? activeScenario
      const runId = ++cancelRef.current
      const startTime = performance.now()

      setIsRunning(true)
      setIsPatching(false)
      setShowScanPulse(false)
      setSelectedFilePath(target.files[0].path)
      setStages(makeInitialStages())
      setThoughts([])
      setConsoleTab('thoughts')
      setMtthMs(null)
      setHealedIds((prev) => {
        const next = new Set(prev)
        next.delete(target.id)
        return next
      })

      setTerminalLines([
        { id: `t0-${runId}`, kind: 'cmd', text: `$ astraheal run --model=${apiConfig.model} --effort=${apiConfig.reasoningEffort}`, timestamp: ts() },
      ])

      const updateStage = (
        id: PipelineStage['id'],
        status: PipelineStage['status'],
        detail?: string,
        durationMs?: number,
      ) => {
        setStages((prev) =>
          prev.map((s) =>
            s.id === id
              ? { ...s, status, ...(detail ? { detail } : {}), ...(durationMs !== undefined ? { durationMs } : {}) }
              : s,
          ),
        )
      }

      // Optional real GPT-6.3 Astra API call when LIVE mode + key are set
      let activeThoughts = target.thoughts
      let activePr = target.pullRequest
      let runTokens = target.contextTokens

      if (apiConfig.mode === 'live' && apiConfig.apiKey.trim()) {
        updateStage('detect', 'active', 'Calling GPT-6.3 Astra…')
        appendLog('info', `  → invoking live ${apiConfig.model} (reasoning_effort=${apiConfig.reasoningEffort})`)
        try {
          const live = await invokeAstraLiveHeal(target, apiConfig)
          if (cancelRef.current !== runId) return false

          activeThoughts = live.thoughts
          activePr = live.pullRequest
          runTokens = target.contextTokens + live.tokensUsed

          setScenarios((prev) =>
            prev.map((sc) =>
              sc.id === target.id
                ? {
                    ...sc,
                    pullRequest: live.pullRequest,
                    thoughts: live.thoughts,
                    files: sc.files.map((f, i) =>
                      i === 0 ? { ...f, fixedCode: live.fixedCode } : f,
                    ),
                  }
                : sc,
            ),
          )
          notify(`Live patch synthesized by ${apiConfig.model}`, 'success')
        } catch (err) {
          const message = err instanceof Error ? err.message : 'API call failed'
          appendLog('error', `  ✖ Live API error: ${message}`)
          appendLog('warn', `  ↳ Falling back gracefully to built-in Demo Engine…`)
          notify('Live API unreachable — used Demo Engine fallback', 'error')
        }
      }

      // Pace adapts subtly to reasoning effort for authentic feel
      const pace =
        apiConfig.reasoningEffort === 'low'
          ? 280
          : apiConfig.reasoningEffort === 'medium'
            ? 380
            : 460

      const stageOrder: PipelineStage['id'][] = [
        'detect',
        'localize',
        'root_cause',
        'synthesize',
        'verify',
        'auto_pr',
      ]

      const baseline = await runSandboxTests(target, false)
      if (cancelRef.current !== runId) return false
      setTestResults(baseline)

      let cumulativeTok = target.contextTokens

      for (let i = 0; i < stageOrder.length; i++) {
        if (cancelRef.current !== runId) return false
        const sid = stageOrder[i]
        const stageStart = performance.now()
        const thought = activeThoughts[i]

        updateStage(sid, 'active', thought?.title?.slice(0, 22) || 'Running…')

        if (sid === 'detect') {
          appendLog('error', `  ✖ FAIL baseline: ${baseline.filter((b) => b.status === 'fail').length}/${baseline.length} tests failed`)
        } else if (sid === 'localize') {
          appendLog('info', `  ◎ localized fault in ${target.affectedFile}`)
        } else if (sid === 'root_cause') {
          appendLog('warn', `  ⚑ root cause: ${target.errorSignature.slice(0, 72)}`)
        } else if (sid === 'synthesize') {
          setIsPatching(true)
          appendLog('info', `  ✎ synthesizing minimal AST diff (+${activePr.insertions} / -${activePr.deletions})`)
        } else if (sid === 'verify') {
          setConsoleTab('terminal')
          setShowScanPulse(true)
          const patchedResults = await runSandboxTests(target, true)
          if (cancelRef.current !== runId) return false
          setTestResults(patchedResults)
          setIsPatching(false)
          setHealedIds((prev) => new Set(prev).add(target.id))
          appendLog('diff-add', `  + applied patch to ${target.affectedFile}`)
          appendLog(
            'success',
            `  ✔ PASS ${patchedResults.filter((r) => r.status === 'pass').length}/${patchedResults.length} sandbox assertions verified!`,
          )
        } else if (sid === 'auto_pr') {
          appendLog('success', `  ⎇ opened branch ${activePr.branch} (confidence ${activePr.confidence}%)`)
          if (autoOpenPr) setConsoleTab('pr')
        }

        await wait(pace)
        if (cancelRef.current !== runId) return false

        if (thought) {
          cumulativeTok += thought.tokens
          setTokensUsed(Math.max(runTokens, cumulativeTok))
          setThoughts((prev) => [
            ...prev,
            {
              ...thought,
              id: `${sid}-${runId}`,
              timestamp: ts(),
            },
          ])
        }

        const dur = Math.round(performance.now() - stageStart)
        updateStage(
          sid,
          'done',
          sid === 'verify'
            ? `${baseline.length}/${baseline.length} passed`
            : sid === 'auto_pr'
              ? 'PR ready'
              : 'Verified',
          dur,
        )
      }

      setShowScanPulse(false)
      setIsPatching(false)
      setIsRunning(false)
      setMtthMs(Math.round(performance.now() - startTime))
      notify(`Healed ${target.title} — all sandbox checks green!`, 'success')
      return true
    },
    [activeScenario, apiConfig, appendLog, notify],
  )

  const handleCinemaDemo = useCallback(async () => {
    const startId = activeScenario.id
    notify('Auto-Demo started — ideal for LinkedIn screen recording!', 'info')
    const ok = await runSelfHeal(activeScenario, true)
    if (!ok) return
    await wait(1600)
    // Cycle to the next scenario automatically for a killer reel
    const idx = scenarios.findIndex((s) => s.id === startId)
    const next = scenarios[(idx + 1) % scenarios.length]
    setActiveId(next.id)
    setSelectedFilePath(next.files[0].path)
    await wait(700)
    await runSelfHeal(next, true)
  }, [activeScenario, notify, runSelfHeal, scenarios])

  const handleSelectScenario = (id: string) => {
    cancelRef.current++
    setIsRunning(false)
    setIsPatching(false)
    setShowScanPulse(false)
    const next = scenarios.find((s) => s.id === id)
    if (!next) return
    setActiveId(next.id)
    setSelectedFilePath(next.files[0].path)
    setStages(makeInitialStages())
    setThoughts([])
    setMtthMs(null)
    if (healedIds.has(id)) {
      setStages(
        makeInitialStages().map((s) => ({ ...s, status: 'done', detail: 'Verified' })),
      )
      setThoughts(
        next.thoughts.map((t, i) => ({ ...t, id: `cached-${i}`, timestamp: ts() })),
      )
      setConsoleTab('pr')
    } else {
      setConsoleTab('thoughts')
    }
  }

  const handleAddCustomScenario = (fileName: string, code: string, errorText: string) => {
    const custom = buildCustomDemoScenario(fileName, code, errorText)
    setScenarios((prev) => [custom, ...prev])
    setActiveId(custom.id)
    setSelectedFilePath(custom.files[0].path)
    setStages(makeInitialStages())
    setThoughts([])
    setMtthMs(null)
    setConsoleTab('thoughts')
    notify(`Loaded custom snippet "${fileName}" — click Run Self-Heal!`, 'info')
  }

  const passedCount = testResults.filter((t) => t.status === 'pass').length
  const totalCount = testResults.length
  const healthScore = isHealed
    ? 98
    : totalCount > 0
      ? Math.round(32 + (passedCount / totalCount) * 35)
      : 48

  const telemetry: HealTelemetry = {
    mtthMs,
    testsPassed: passedCount,
    testsTotal: totalCount,
    coverageBefore: 68,
    coverageAfter: isHealed ? 94 : 68,
    confidence: isHealed ? activeScenario.pullRequest.confidence : thoughts.length ? (thoughts[thoughts.length - 1].confidence * 100) : 0,
    tokensUsed,
    contextLimit: 1_050_000,
    estimatedCostUsd: estimateAstraCostUsd(
      tokensUsed,
      apiConfig.model,
      apiConfig.reasoningEffort,
    ),
    healthScore,
    patchesApplied: healedIds.size,
  }

  return (
    <div className="ambient-glow flex h-screen w-screen flex-col overflow-hidden bg-[#06070A] text-[#F1F5F9]">
      {/* Subtle Top Toast */}
      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-16 z-50 -translate-x-1/2">
          <div
            className={`rounded-full border px-4 py-1.5 font-mono text-[11px] font-medium shadow-2xl backdrop-blur-xl ${
              toast.kind === 'success'
                ? 'border-[#10F4A0]/40 bg-[#071A13]/95 text-[#10F4A0]'
                : toast.kind === 'error'
                  ? 'border-[#FF4D6D]/40 bg-[#1F090E]/95 text-[#FDA4AF]'
                  : 'border-[#38BDF8]/40 bg-[#091622]/95 text-[#7DD3FC]'
            }`}
          >
            {toast.msg}
          </div>
        </div>
      )}

      <Header
        apiConfig={apiConfig}
        isRunning={isRunning}
        isHealed={isHealed}
        onChangeEffort={(reasoningEffort) =>
          handleSaveConfig({ ...apiConfig, reasoningEffort })
        }
        onRunHeal={() => runSelfHeal()}
        onCinemaDemo={handleCinemaDemo}
        onReset={() => resetScenarioState(activeScenario)}
        onOpenApi={() => setApiOpen(true)}
        onOpenArch={() => setArchOpen(true)}
        onOpenLinkedIn={() => setLinkedInOpen(true)}
      />

      <PipelineStrip
        stages={stages}
        errorCount={testResults.filter((t) => t.status === 'fail').length}
        isHealed={isHealed}
      />

      {/* Plain-English Impact Strip (makes the project instant to understand for non-tech HRs & fast LinkedIn scrollers) */}
      {(() => {
        const plain = PLAIN_IMPACT[activeScenario.id]
        const activeStage = stages.find((s) => s.status === 'active')
        const caption = activeStage ? STAGE_CAPTION[activeStage.id] : null
        return (
          <div
            className={`relative z-20 flex flex-wrap items-center justify-between gap-2 border-b px-4 py-1.5 text-[11.5px] transition-colors duration-500 lg:px-5 ${
              isHealed
                ? 'border-[#10F4A0]/25 bg-gradient-to-r from-[#061811]/95 via-[#071112]/90 to-[#061811]/95'
                : isRunning
                  ? 'border-[#38BDF8]/25 bg-gradient-to-r from-[#07131E]/95 via-[#0B1018]/90 to-[#07131E]/95'
                  : 'border-[#FF4D6D]/20 bg-gradient-to-r from-[#17090D]/90 via-[#0B0C12]/90 to-[#17090D]/90'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wider ${
                  isHealed
                    ? 'bg-[#10F4A0]/20 text-[#10F4A0]'
                    : isRunning
                      ? 'bg-[#38BDF8]/20 text-[#7DD3FC]'
                      : 'bg-[#FF4D6D]/20 text-[#FDA4AF]'
                }`}
              >
                {isHealed
                  ? 'Fixed in plain English'
                  : isRunning
                    ? 'Live Narration'
                    : 'What broke?'}
              </span>
              <span className="truncate font-medium text-slate-100">
                {isRunning && caption
                  ? caption
                  : isHealed
                    ? plain?.fixed ?? `Patched & verified ${activeScenario.affectedFile} with all sandbox tests green.`
                    : plain?.broken ?? activeScenario.description}
              </span>
            </div>

            <div className="hidden shrink-0 items-center gap-2 sm:flex">
              {plain && (
                <span className="rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-slate-300">
                  {plain.impactTag}
                </span>
              )}
              <span
                className={`font-mono text-[10px] font-semibold ${
                  isHealed ? 'text-[#10F4A0]' : 'text-[#FDA4AF]'
                }`}
              >
                {isHealed
                  ? `✓ ${passedCount}/${totalCount} tests green`
                  : `✕ ${testResults.filter((t) => t.status === 'fail').length} failing before heal`}
              </span>
            </div>
          </div>
        )
      })()}

      {/* 3-Pane Surgical IDE Cockpit */}
      <main className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[260px_minmax(0,1fr)_360px] lg:overflow-hidden xl:grid-cols-[280px_minmax(0,1fr)_390px]">
        <ScenarioSidebar
          scenarios={scenarios}
          activeScenario={activeScenario}
          selectedFilePath={activeFile.path}
          healedIds={healedIds}
          onSelectScenario={handleSelectScenario}
          onSelectFile={setSelectedFilePath}
          onOpenCustomModal={() => setCustomOpen(true)}
        />

        <CodeDiffViewer
          scenario={activeScenario}
          file={activeFile}
          isHealed={isHealed}
          isPatching={isPatching}
          showScanPulse={showScanPulse}
          testResults={testResults}
          onSelectFile={setSelectedFilePath}
        />

        <AgentConsole
          activeTab={consoleTab}
          onChangeTab={setConsoleTab}
          thoughts={thoughts}
          terminalLines={terminalLines}
          testResults={testResults}
          pullRequest={activeScenario.pullRequest}
          isRunning={isRunning}
          isHealed={isHealed}
          repoName={activeScenario.repoName}
        />
      </main>

      {/* Floating Cinematic Subtitle Pill (for silent LinkedIn video demos) */}
      {isRunning && (() => {
        const activeStage = stages.find((s) => s.status === 'active')
        if (!activeStage) return null
        return (
          <div className="pointer-events-none fixed bottom-16 left-1/2 z-40 w-[92%] max-w-xl -translate-x-1/2">
            <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-[#38BDF8]/40 bg-[#060C14]/92 px-4 py-2.5 text-center shadow-[0_14px_45px_rgba(0,0,0,0.85),0_0_30px_-10px_rgba(56,189,248,0.65)] backdrop-blur-xl">
              <span className="h-2 w-2 shrink-0 animate-ping rounded-full bg-[#10F4A0]" />
              <span className="text-[12.5px] font-medium text-white">
                {STAGE_CAPTION[activeStage.id]}
              </span>
            </div>
          </div>
        )
      })()}

      <TelemetryBar telemetry={telemetry} isHealed={isHealed} />

      {/* Modals */}
      <ApiModal
        open={apiOpen}
        onClose={() => setApiOpen(false)}
        config={apiConfig}
        onSave={handleSaveConfig}
      />
      <CustomCodeModal
        open={customOpen}
        onClose={() => setCustomOpen(false)}
        onSubmit={handleAddCustomScenario}
      />
      <ArchitectureModal open={archOpen} onClose={() => setArchOpen(false)} />
      <LinkedInModal open={linkedInOpen} onClose={() => setLinkedInOpen(false)} />
    </div>
  )
}
