export type ReasoningEffort = 'low' | 'medium' | 'high' | 'xhigh' | 'max'
export type AstraModelId = 'gpt-6.3-astra' | 'gpt-6.3-astra-fast'
export type AgentMode = 'demo' | 'live'

export type PipelineStageId =
  | 'detect'
  | 'localize'
  | 'root_cause'
  | 'synthesize'
  | 'verify'
  | 'auto_pr'

export type StageStatus = 'idle' | 'active' | 'done' | 'error'

export interface PipelineStage {
  id: PipelineStageId
  label: string
  shortLabel: string
  detail: string
  status: StageStatus
  durationMs?: number
}

export interface CodeFile {
  path: string
  name: string
  language: 'typescript' | 'javascript' | 'tsx'
  role: 'target' | 'dependency' | 'test'
  buggyCode: string
  fixedCode: string
  highlightBugLines?: number[]
  summary: string
}

export interface GraphNode {
  id: string
  label: string
  sublabel: string
  x: number
  y: number
  kind: 'entry' | 'bug' | 'store' | 'test' | 'service'
  filePath?: string
}

export interface GraphEdge {
  from: string
  to: string
  label?: string
  faultPath?: boolean
}

export interface TestCaseResult {
  id: string
  name: string
  suite: string
  status: 'pending' | 'running' | 'pass' | 'fail'
  durationMs: number
  errorMessage?: string
  expected?: string
  received?: string
}

export interface ThoughtStep {
  id: string
  stage: PipelineStageId
  title: string
  body: string
  confidence: number
  tokens: number
  timestamp: string
  kind: 'analysis' | 'hypothesis' | 'patch' | 'verification'
}

export interface TerminalLine {
  id: string
  kind: 'cmd' | 'info' | 'error' | 'warn' | 'success' | 'dim' | 'diff-add' | 'diff-del'
  text: string
  timestamp: string
}

export interface PullRequestSummary {
  branch: string
  title: string
  commitMessage: string
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM'
  riskScore: number
  confidence: number
  filesChanged: number
  insertions: number
  deletions: number
  rootCause: string
  fixStrategy: string
  verificationNotes: string[]
  regressionRisk: 'LOW' | 'MINIMAL' | 'MEDIUM'
}

export interface BugScenario {
  id: string
  slug: string
  category: string
  title: string
  repoName: string
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM'
  cwe?: string
  errorSignature: string
  stackTrace: string
  description: string
  affectedFile: string
  files: CodeFile[]
  graphNodes: GraphNode[]
  graphEdges: GraphEdge[]
  contextTokens: number
  thoughts: Omit<ThoughtStep, 'id' | 'timestamp'>[]
  pullRequest: PullRequestSummary
  /** Real runnable test suite identifier for browser sandbox execution */
  sandboxId: 'checkout-race' | 'jwt-sqli' | 'react-leak' | 'custom'
  isCustom?: boolean
}

export interface ApiConfig {
  mode: AgentMode
  apiKey: string
  model: AstraModelId
  reasoningEffort: ReasoningEffort
  baseUrl: string
}

export interface HealTelemetry {
  mtthMs: number | null
  testsPassed: number
  testsTotal: number
  coverageBefore: number
  coverageAfter: number
  confidence: number
  tokensUsed: number
  contextLimit: number
  estimatedCostUsd: number
  healthScore: number
  patchesApplied: number
}
