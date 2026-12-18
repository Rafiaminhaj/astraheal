import {
  FileCode2,
  FlaskConical,
  AlertOctagon,
  Plus,
  CheckCircle2,
  FolderGit2,
  ShieldAlert,
  Zap,
  GitBranch,
} from 'lucide-react'
import type { BugScenario } from '../types/agent'

interface ScenarioSidebarProps {
  scenarios: BugScenario[]
  activeScenario: BugScenario
  selectedFilePath: string
  healedIds: Set<string>
  onSelectScenario: (id: string) => void
  onSelectFile: (path: string) => void
  onOpenCustomModal: () => void
}

export function ScenarioSidebar({
  scenarios,
  activeScenario,
  selectedFilePath,
  healedIds,
  onSelectScenario,
  onSelectFile,
  onOpenCustomModal,
}: ScenarioSidebarProps) {
  return (
    <aside className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto border-r border-white/[0.06] bg-[#080A10]/70 p-3">
      {/* Bug Scenarios */}
      <div>
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
            Incident Queue ({scenarios.length})
          </span>
          <button
            onClick={onOpenCustomModal}
            className="inline-flex items-center gap-1 rounded-md border border-[#10F4A0]/25 bg-[#10F4A0]/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#10F4A0] transition hover:bg-[#10F4A0]/20"
          >
            <Plus className="h-2.5 w-2.5" />
            Custom
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {scenarios.map((sc) => {
            const active = sc.id === activeScenario.id
            const healed = healedIds.has(sc.id)
            return (
              <button
                key={sc.id}
                onClick={() => onSelectScenario(sc.id)}
                className={`group relative w-full rounded-xl border p-2.5 text-left transition-all ${
                  active
                    ? 'border-[#10F4A0]/35 bg-gradient-to-br from-[#10F4A0]/[0.09] via-[#0E121A] to-[#38BDF8]/[0.05] shadow-[0_0_24px_-12px_rgba(16,244,160,0.6)]'
                    : 'border-white/[0.06] bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {sc.category === 'Security' ? (
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#FF4D6D]" />
                    ) : sc.category === 'Performance' ? (
                      <Zap className="h-3.5 w-3.5 shrink-0 text-[#FBBF24]" />
                    ) : (
                      <AlertOctagon className="h-3.5 w-3.5 shrink-0 text-[#FF4D6D]" />
                    )}
                    <span className="truncate font-mono text-[10px] text-slate-400">
                      {sc.repoName}
                    </span>
                  </div>

                  {healed ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#10F4A0]/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#10F4A0]">
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      HEALED
                    </span>
                  ) : (
                    <span
                      className={`shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[9px] font-semibold ${
                        sc.severity === 'CRITICAL'
                          ? 'bg-[#FF4D6D]/15 text-[#FF4D6D]'
                          : 'bg-[#FBBF24]/15 text-[#FBBF24]'
                      }`}
                    >
                      {sc.severity}
                    </span>
                  )}
                </div>

                <p className="mt-1.5 text-[12.5px] font-semibold leading-snug text-white">
                  {sc.title}
                </p>

                <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500">
                  <span className="font-mono">{sc.cwe ?? sc.category}</span>
                  <span className="font-mono">{Math.round(sc.contextTokens / 1000)}k ctx</span>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Repository Explorer */}
      <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-2.5">
        <div className="mb-2 flex items-center gap-1.5 text-slate-300">
          <FolderGit2 className="h-3.5 w-3.5 text-[#38BDF8]" />
          <span className="truncate font-mono text-[11px] font-semibold">
            {activeScenario.repoName}
          </span>
        </div>

        <div className="flex flex-col gap-1">
          {activeScenario.files.map((file) => {
            const isSelected = file.path === selectedFilePath
            const isHealed = healedIds.has(activeScenario.id)
            return (
              <button
                key={file.path}
                onClick={() => onSelectFile(file.path)}
                className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left transition ${
                  isSelected
                    ? 'bg-white/[0.08] text-white'
                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  {file.role === 'test' ? (
                    <FlaskConical
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isHealed ? 'text-[#10F4A0]' : 'text-[#FBBF24]'
                      }`}
                    />
                  ) : (
                    <FileCode2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        file.role === 'target'
                          ? isHealed
                            ? 'text-[#10F4A0]'
                            : 'text-[#FF4D6D]'
                          : 'text-[#38BDF8]'
                      }`}
                    />
                  )}
                  <span className="truncate font-mono text-[11px]">{file.name}</span>
                </div>

                {file.role === 'target' && (
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      isHealed ? 'bg-[#10F4A0]' : 'bg-[#FF4D6D]'
                    }`}
                  />
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Active Incident Stacktrace */}
      <div className="mt-auto rounded-xl border border-[#FF4D6D]/20 bg-[#140A0D]/75 p-2.5">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FF4D6D]">
            <GitBranch className="h-3 w-3" />
            Fault Signal
          </span>
          <span className="font-mono text-[9px] text-slate-500">live stderr</span>
        </div>
        <p className="font-mono text-[10.5px] leading-relaxed text-[#FDA4AF]">
          {activeScenario.errorSignature}
        </p>
        <pre className="mt-1.5 max-h-24 overflow-auto whitespace-pre-wrap font-mono text-[9.5px] leading-relaxed text-slate-400">
          {activeScenario.stackTrace}
        </pre>
      </div>
    </aside>
  )
}
