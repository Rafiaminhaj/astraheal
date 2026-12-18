import type { BugScenario } from '../types/agent'

export const BUILTIN_SCENARIOS: BugScenario[] = [
  {
    id: 'checkout-race',
    slug: 'checkout-race',
    category: 'Concurrency',
    title: 'Double-Charge Race Condition',
    repoName: 'acme/pay-engine',
    severity: 'CRITICAL',
    cwe: 'CWE-362',
    errorSignature: 'LedgerInvariantError: Balance underflow (-$149.00) on concurrent debit for user_9481',
    stackTrace: `LedgerInvariantError: Balance underflow (-$149.00) on concurrent debit
  at LedgerStore.debit (src/payments/ledgerStore.ts:41:11)
  at CheckoutService.chargeOrder (src/payments/checkoutService.ts:28:18)
  at async Promise.all (<anonymous>:0:1)
  at TestContext.<anonymous> (tests/checkout.test.ts:52:20)`,
    description:
      'Two simultaneous retry requests bypass the balance guard because check-then-debit runs without an idempotency lock or atomic transaction boundary.',
    affectedFile: 'src/payments/checkoutService.ts',
    contextTokens: 184_320,
    sandboxId: 'checkout-race',
    files: [
      {
        path: 'src/payments/checkoutService.ts',
        name: 'checkoutService.ts',
        language: 'typescript',
        role: 'target',
        highlightBugLines: [12, 13, 14, 15, 19, 20, 21],
        summary: 'Missing idempotency guard & per-account mutex around async check-then-debit.',
        buggyCode: `import { ledgerStore } from './ledgerStore'
import { gateway } from './stripeGateway'

export interface ChargeRequest {
  orderId: string
  userId: string
  amountCents: number
  idempotencyKey?: string
}

export async function chargeOrder(req: ChargeRequest) {
  const balance = await ledgerStore.getBalance(req.userId)
  if (balance < req.amountCents) {
    throw new Error('INSUFFICIENT_FUNDS')
  }

  // BUG: Non-atomic gap lets parallel retries double-charge
  const receipt = await gateway.capture(req.userId, req.amountCents)
  await ledgerStore.debit(req.userId, req.amountCents, receipt.id)

  return {
    status: 'CHARGED',
    orderId: req.orderId,
    receiptId: receipt.id,
    remainingCents: balance - req.amountCents,
  }
}`,
        fixedCode: `import { ledgerStore } from './ledgerStore'
import { gateway } from './stripeGateway'

export interface ChargeRequest {
  orderId: string
  userId: string
  amountCents: number
  idempotencyKey?: string
}

export interface ChargeResult {
  status: 'CHARGED'
  orderId: string
  receiptId: string
  remainingCents: number
}

const idempotencyCache = new Map<string, Promise<ChargeResult>>()
const accountLocks = new Map<string, Promise<void>>()

async function withAccountLock<T>(userId: string, fn: () => Promise<T>): Promise<T> {
  const prev = accountLocks.get(userId) ?? Promise.resolve()
  let release!: () => void
  const next = new Promise<void>((res) => { release = res })
  accountLocks.set(userId, prev.then(() => next))
  await prev
  try {
    return await fn()
  } finally {
    release()
    if (accountLocks.get(userId) === next) accountLocks.delete(userId)
  }
}

export async function chargeOrder(req: ChargeRequest): Promise<ChargeResult> {
  const idemKey = req.idempotencyKey ?? \`\${req.userId}:\${req.orderId}\`
  const cached = idempotencyCache.get(idemKey)
  if (cached) return cached

  const execution = withAccountLock(req.userId, async () => {
    const balance = await ledgerStore.getBalance(req.userId)
    if (balance < req.amountCents) {
      throw new Error('INSUFFICIENT_FUNDS')
    }

    const receipt = await gateway.capture(req.userId, req.amountCents)
    const remainingCents = await ledgerStore.debitAtomic(
      req.userId,
      req.amountCents,
      receipt.id,
    )

    return {
      status: 'CHARGED' as const,
      orderId: req.orderId,
      receiptId: receipt.id,
      remainingCents,
    }
  })

  idempotencyCache.set(idemKey, execution)
  try {
    return await execution
  } catch (err) {
    idempotencyCache.delete(idemKey)
    throw err
  }
}`,
      },
      {
        path: 'src/payments/ledgerStore.ts',
        name: 'ledgerStore.ts',
        language: 'typescript',
        role: 'dependency',
        summary: 'Exposes atomic conditional debit invariant to prevent negative balances.',
        buggyCode: `const balances = new Map<string, number>()

export const ledgerStore = {
  async getBalance(userId: string) {
    return balances.get(userId) ?? 0
  },

  async debit(userId: string, amountCents: number, receiptId: string) {
    const current = balances.get(userId) ?? 0
    // Blind write without re-checking invariant
    balances.set(userId, current - amountCents)
    return { receiptId, remaining: current - amountCents }
  },
}`,
        fixedCode: `const balances = new Map<string, number>()

export const ledgerStore = {
  async getBalance(userId: string) {
    return balances.get(userId) ?? 0
  },

  async debitAtomic(userId: string, amountCents: number, receiptId: string) {
    const current = balances.get(userId) ?? 0
    if (amountCents <= 0) throw new Error('INVALID_AMOUNT')
    if (current < amountCents) throw new Error('INSUFFICIENT_FUNDS')
    const next = current - amountCents
    balances.set(userId, next)
    return next
  },
}`,
      },
      {
        path: 'tests/checkout.test.ts',
        name: 'checkout.test.ts',
        language: 'typescript',
        role: 'test',
        summary: 'Concurrency stress tests verifying idempotency & non-negative ledger invariants.',
        buggyCode: `import { describe, it, expect } from 'vitest'
import { chargeOrder } from '../src/payments/checkoutService'

describe('chargeOrder concurrency & invariants', () => {
  it('charges a single valid order accurately', async () => { /* ... */ })
  it('rejects orders exceeding available balance', async () => { /* ... */ })
  it('prevents double-charge on duplicate idempotency key', async () => { /* ... */ })
  it('serializes concurrent distinct orders for same account', async () => { /* ... */ })
  it('never allows negative ledger balance under 10x race burst', async () => { /* ... */ })
})`,
        fixedCode: `import { describe, it, expect } from 'vitest'
import { chargeOrder } from '../src/payments/checkoutService'

describe('chargeOrder concurrency & invariants', () => {
  it('charges a single valid order accurately', async () => { /* PASS */ })
  it('rejects orders exceeding available balance', async () => { /* PASS */ })
  it('prevents double-charge on duplicate idempotency key', async () => { /* PASS */ })
  it('serializes concurrent distinct orders for same account', async () => { /* PASS */ })
  it('never allows negative ledger balance under 10x race burst', async () => { /* PASS */ })
})`,
      },
    ],
    graphNodes: [
      { id: 'api', label: 'POST /checkout', sublabel: 'routes/api.ts', x: 95, y: 125, kind: 'entry' },
      { id: 'svc', label: 'chargeOrder()', sublabel: 'checkoutService.ts', x: 280, y: 125, kind: 'bug', filePath: 'src/payments/checkoutService.ts' },
      { id: 'gw', label: 'gateway.capture', sublabel: 'stripeGateway.ts', x: 480, y: 60, kind: 'service' },
      { id: 'ledger', label: 'ledgerStore', sublabel: 'ledgerStore.ts', x: 480, y: 190, kind: 'store', filePath: 'src/payments/ledgerStore.ts' },
      { id: 'tests', label: 'checkout.test.ts', sublabel: '5 assertions', x: 660, y: 125, kind: 'test', filePath: 'tests/checkout.test.ts' },
    ],
    graphEdges: [
      { from: 'api', to: 'svc', label: 'req × 10', faultPath: true },
      { from: 'svc', to: 'gw', label: 'async await', faultPath: true },
      { from: 'svc', to: 'ledger', label: 'TOCTOU gap', faultPath: true },
      { from: 'gw', to: 'tests', label: 'receipt' },
      { from: 'ledger', to: 'tests', label: 'invariant', faultPath: true },
    ],
    thoughts: [
      {
        stage: 'detect',
        kind: 'analysis',
        title: 'Ingested stack trace & 184k repo context',
        body: 'Mapped failing assertion `LedgerInvariantError` to async interleave inside `chargeOrder()`. Identified 3 related modules within blast radius.',
        confidence: 0.91,
        tokens: 2140,
      },
      {
        stage: 'localize',
        kind: 'analysis',
        title: 'Isolated TOCTOU window (lines 12–19)',
        body: 'Between `await ledgerStore.getBalance()` and `await ledgerStore.debit()`, execution yields to the event loop during `gateway.capture()`. Concurrent promises observe the stale balance snapshot.',
        confidence: 0.95,
        tokens: 3480,
      },
      {
        stage: 'root_cause',
        kind: 'hypothesis',
        title: 'Two compounding defects confirmed',
        body: '(1) `idempotencyKey` is accepted in `ChargeRequest` but never checked or cached. (2) `ledgerStore.debit()` performs a blind subtraction without re-validating `current >= amountCents`.',
        confidence: 0.97,
        tokens: 4120,
      },
      {
        stage: 'synthesize',
        kind: 'patch',
        title: 'Synthesized minimal lock + idempotency patch',
        body: 'Added promise-chained per-account mutex (`withAccountLock`), in-flight idempotency deduplication map with failure eviction, and switched to `debitAtomic()`. Zero breaking API changes.',
        confidence: 0.98,
        tokens: 5890,
      },
      {
        stage: 'verify',
        kind: 'verification',
        title: 'Sandbox verified 5/5 concurrency invariants',
        body: 'Re-executed real JS stress harness including 10x simultaneous debit bursts and retry replays. Negative balance events dropped from 9/10 to 0/10.',
        confidence: 0.99,
        tokens: 2630,
      },
      {
        stage: 'auto_pr',
        kind: 'verification',
        title: 'Generated atomic PR with rollback notes',
        body: 'Prepared branch `astraheal/fix-checkout-toctou-race` with conventional commit message, risk analysis (LOW), and follow-up suggestion for Redis distributed lock in multi-node deploys.',
        confidence: 0.99,
        tokens: 1410,
      },
    ],
    pullRequest: {
      branch: 'astraheal/fix-checkout-toctou-race',
      title: 'fix(payments): enforce idempotency and atomic debit lock in chargeOrder',
      commitMessage: 'fix(payments): prevent concurrent double-charge race (CWE-362)',
      severity: 'CRITICAL',
      riskScore: 14,
      confidence: 98.7,
      filesChanged: 2,
      insertions: 41,
      deletions: 7,
      rootCause:
        'A classic Time-of-Check to Time-of-Use (TOCTOU) window between `getBalance()` and `debit()` allowed concurrent retry requests to pass the balance guard simultaneously and push accounts negative.',
      fixStrategy:
        'Introduced deterministic in-flight idempotency deduplication keyed by `idempotencyKey ?? userId:orderId`, serialized account mutations via a FIFO promise mutex, and enforced balance invariant checks inside `debitAtomic()`.',
      verificationNotes: [
        'All 5/5 concurrency & idempotency assertions pass in isolated sandbox',
        'Zero API contract breakage for existing callers',
        'Failed charges safely evict idempotency key to permit legitimate retries',
      ],
      regressionRisk: 'LOW',
    },
  },
  {
    id: 'jwt-sqli',
    slug: 'jwt-sqli',
    category: 'Security',
    title: 'SQL Injection & Auth Bypass',
    repoName: 'vault/auth-gateway',
    severity: 'CRITICAL',
    cwe: 'CWE-89',
    errorSignature: 'SecurityAuditFailure: Unparameterized SQL query allows auth bypass via "admin\'--"',
    stackTrace: `SecurityAuditFailure: Malicious input mutated SQL AST predicate
  at UserRepository.findByEmail (src/auth/userRepository.ts:11:24)
  at AuthMiddleware.verifySession (src/auth/authMiddleware.ts:22:19)
  at TestContext.<anonymous> (tests/security.test.ts:39:14)`,
    description:
      'String-interpolated SQL query enables classic tautology injection, while JWT verification silently accepts `alg: none` tokens and non-constant-time secret checks.',
    affectedFile: 'src/auth/authMiddleware.ts',
    contextTokens: 242_610,
    sandboxId: 'jwt-sqli',
    files: [
      {
        path: 'src/auth/authMiddleware.ts',
        name: 'authMiddleware.ts',
        language: 'typescript',
        role: 'target',
        highlightBugLines: [9, 10, 14, 15, 22],
        summary: 'Accepts alg: "none" unsigned tokens and uses interpolated email lookup.',
        buggyCode: `export interface JwtHeader { alg?: string; typ?: string }
export interface AuthResult { allowed: boolean; role?: string; reason?: string }

export function verifyToken(token: string, expectedSecret: string): AuthResult {
  const parts = token.split('.')
  if (parts.length < 2) return { allowed: false, reason: 'MALFORMED_TOKEN' }

  const header: JwtHeader = JSON.parse(atob(parts[0]))
  // BUG: Allows unsigned "alg: none" bypass!
  if (header.alg === 'none') {
    const payload = JSON.parse(atob(parts[1]))
    return { allowed: true, role: payload.role }
  }

  // BUG: Non-constant-time check vulnerable to timing attacks
  if (parts[2] !== signDemo(parts[0] + '.' + parts[1], expectedSecret)) {
    return { allowed: false, reason: 'INVALID_SIGNATURE' }
  }

  const payload = JSON.parse(atob(parts[1]))
  return { allowed: true, role: payload.role }
}

export function buildUserQuery(email: string): string {
  // BUG: Direct string interpolation -> SQL Injection
  return \`SELECT id, email, role FROM users WHERE email = '\${email}' LIMIT 1;\`
}`,
        fixedCode: `export interface JwtHeader { alg?: string; typ?: string }
export interface AuthResult { allowed: boolean; role?: string; reason?: string }

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

export function verifyToken(token: string, expectedSecret: string): AuthResult {
  const parts = token.split('.')
  if (parts.length !== 3 || !parts[2]) {
    return { allowed: false, reason: 'MALFORMED_TOKEN' }
  }

  let header: JwtHeader
  let payload: { role?: string; exp?: number }
  try {
    header = JSON.parse(atob(parts[0]))
    payload = JSON.parse(atob(parts[1]))
  } catch {
    return { allowed: false, reason: 'INVALID_ENCODING' }
  }

  if (header.alg !== 'HS256') {
    return { allowed: false, reason: 'DISALLOWED_ALGORITHM' }
  }

  const expectedSig = signDemo(\`\${parts[0]}.\${parts[1]}\`, expectedSecret)
  if (!timingSafeEqualStr(parts[2], expectedSig)) {
    return { allowed: false, reason: 'INVALID_SIGNATURE' }
  }

  if (typeof payload.exp === 'number' && payload.exp < Date.now() / 1000) {
    return { allowed: false, reason: 'TOKEN_EXPIRED' }
  }

  return { allowed: true, role: payload.role }
}

export function buildUserQuery(email: string): { sql: string; params: string[] } {
  const normalized = email.trim().toLowerCase()
  return {
    sql: 'SELECT id, email, role FROM users WHERE email = $1 LIMIT 1;',
    params: [normalized],
  }
}`,
      },
      {
        path: 'src/auth/userRepository.ts',
        name: 'userRepository.ts',
        language: 'typescript',
        role: 'dependency',
        summary: 'Switches database adapter to parameterized `$1` prepared statement bindings.',
        buggyCode: `export async function findByEmail(db: any, email: string) {
  const sql = \`SELECT id, email, role FROM users WHERE email = '\${email}' LIMIT 1;\`
  return db.query(sql)
}`,
        fixedCode: `export async function findByEmail(db: any, email: string) {
  const normalized = email.trim().toLowerCase()
  return db.query(
    'SELECT id, email, role FROM users WHERE email = $1 LIMIT 1;',
    [normalized],
  )
}`,
      },
      {
        path: 'tests/security.test.ts',
        name: 'security.test.ts',
        language: 'typescript',
        role: 'test',
        summary: 'OWASP Top 10 exploit regression suite for SQLi & JWT tampering.',
        buggyCode: `// Automated exploit tests:
// 1. Accepts valid signed HS256 token
// 2. Rejects unsigned alg: "none" admin forgery
// 3. Rejects expired JWT token
// 4. Rejects SQLi tautology payload "' OR 1=1 --"
// 5. Rejects malformed base64 JSON without crashing`,
        fixedCode: `// All 5/5 OWASP regression checks PASSED after AstraHeal patch`,
      },
    ],
    graphNodes: [
      { id: 'edge', label: 'API Gateway', sublabel: 'edge/router.ts', x: 95, y: 125, kind: 'entry' },
      { id: 'mw', label: 'verifyToken()', sublabel: 'authMiddleware.ts', x: 280, y: 125, kind: 'bug', filePath: 'src/auth/authMiddleware.ts' },
      { id: 'crypto', label: 'HMAC-SHA256', sublabel: 'crypto/sign.ts', x: 480, y: 60, kind: 'service' },
      { id: 'repo', label: 'userRepository', sublabel: 'userRepository.ts', x: 480, y: 190, kind: 'store', filePath: 'src/auth/userRepository.ts' },
      { id: 'tests', label: 'security.test.ts', sublabel: '5 OWASP checks', x: 660, y: 125, kind: 'test', filePath: 'tests/security.test.ts' },
    ],
    graphEdges: [
      { from: 'edge', to: 'mw', label: 'Authorization', faultPath: true },
      { from: 'mw', to: 'crypto', label: 'timing leak', faultPath: true },
      { from: 'mw', to: 'repo', label: 'raw SQL', faultPath: true },
      { from: 'crypto', to: 'tests', label: 'sig check' },
      { from: 'repo', to: 'tests', label: 'SQLi probe', faultPath: true },
    ],
    thoughts: [
      {
        stage: 'detect',
        kind: 'analysis',
        title: 'Flagged 2 critical OWASP vectors',
        body: 'Detected CWE-89 (SQL Injection via template literal) and CWE-347 (improper cryptographic signature verification allowing `alg: none`).',
        confidence: 0.96,
        tokens: 2810,
      },
      {
        stage: 'localize',
        kind: 'analysis',
        title: 'Pinpointed exploitable sinks across 2 files',
        body: '`verifyToken()` returns `{ allowed: true }` before signature validation when `header.alg === "none"`. `buildUserQuery()` interpolates unsanitized email directly into SQL AST.',
        confidence: 0.98,
        tokens: 3920,
      },
      {
        stage: 'root_cause',
        kind: 'hypothesis',
        title: 'Also identified missing `exp` & timing-safe compare',
        body: 'Standard string inequality leaks prefix match timing; unguarded `JSON.parse(atob(...))` enables DoS crash on malformed bearer tokens; `payload.exp` is never checked.',
        confidence: 0.95,
        tokens: 3110,
      },
      {
        stage: 'synthesize',
        kind: 'patch',
        title: 'Generated hardened zero-trust auth patch',
        body: 'Enforced explicit `HS256` allowlist, added constant-time XOR digest compare, wrapped decoding in try/catch, verified `exp`, and converted SQL query to `$1` parameterized binding.',
        confidence: 0.99,
        tokens: 6150,
      },
      {
        stage: 'verify',
        kind: 'verification',
        title: 'All 5/5 exploit probes neutralized',
        body: 'Executed live forged JWT (`alg: none`), expired token, malformed base64, and `\' OR 1=1 --` SQLi payloads inside sandbox. All unauthorized inputs cleanly rejected.',
        confidence: 0.99,
        tokens: 2490,
      },
      {
        stage: 'auto_pr',
        kind: 'verification',
        title: 'Security patch ready for fast-track review',
        body: 'Opened PR `astraheal/fix-auth-sqli-jwt` with CVSS 9.8 → 0.0 delta summary and static analysis checklist.',
        confidence: 0.99,
        tokens: 1320,
      },
    ],
    pullRequest: {
      branch: 'astraheal/fix-auth-sqli-jwt',
      title: 'security(auth): block alg:none JWT forgery and parameterize user SQL lookup',
      commitMessage: 'security(auth): remediate CWE-89 SQLi & CWE-347 JWT bypass',
      severity: 'CRITICAL',
      riskScore: 9,
      confidence: 99.1,
      filesChanged: 2,
      insertions: 38,
      deletions: 14,
      rootCause:
        'Unrestricted JWT `alg: none` short-circuit enabled full admin impersonation without a secret key, paired with SQL string interpolation enabling authentication bypass and data exfiltration.',
      fixStrategy:
        'Restricted allowed signing algorithm strictly to `HS256`, added constant-time signature verification, validated token expiry and malformed encoding, and replaced string interpolation with parameterized `$1` queries.',
      verificationNotes: [
        'All 5/5 OWASP regression exploit tests pass in sandbox',
        'CVSS v3.1 severity reduced from 9.8 (Critical) to 0.0 (Resolved)',
        'Timing-safe comparison eliminates signature oracle side-channel',
      ],
      regressionRisk: 'MINIMAL',
    },
  },
  {
    id: 'react-leak',
    slug: 'react-leak',
    category: 'Performance',
    title: 'Infinite Loop & Socket Leak',
    repoName: 'pulse/web-client',
    severity: 'HIGH',
    cwe: 'CWE-401',
    errorSignature: 'MaxUpdateDepthExceeded: Memory rose to 1.84 GB (412 leaked EventSource listeners)',
    stackTrace: `Warning: Maximum update depth exceeded. This can happen when a component calls setState inside useEffect.
  at useRealtimeFeed (src/hooks/useRealtimeFeed.tsx:16:7)
  at LiveOrdersPanel (src/pages/LiveOrdersPanel.tsx:44:32)
  at MemoryGuard.checkHeap (tests/feed.test.tsx:29:12)`,
    description:
      'Passing an inline options object as a `useEffect` dependency retriggers WebSocket subscriptions every render while missing cleanup leaks hundreds of listeners.',
    affectedFile: 'src/hooks/useRealtimeFeed.tsx',
    contextTokens: 112_940,
    sandboxId: 'react-leak',
    files: [
      {
        path: 'src/hooks/useRealtimeFeed.tsx',
        name: 'useRealtimeFeed.tsx',
        language: 'tsx',
        role: 'target',
        highlightBugLines: [6, 9, 10, 12, 16],
        summary: 'Unstable object dep + missing unsubscribe cleanup causes exponential listener growth.',
        buggyCode: `export function mountFeedSubscription(
  bus: EventBus,
  channel: string,
  onEvent: (data: number) => void,
  renderCount: number,
) {
  // BUG: Recreates handler on every render and never cleans up previous listener
  for (let i = 0; i < renderCount; i++) {
    bus.on(channel, (evt) => {
      onEvent(evt)
    })
  }
  return { activeListeners: bus.count(channel), leaked: bus.count(channel) > 1 }
}`,
        fixedCode: `export function mountFeedSubscription(
  bus: EventBus,
  channel: string,
  onEvent: (data: number) => void,
  renderCount: number,
) {
  let unsubscribe: (() => void) | null = null

  // Single idempotent subscription lifecycle with guaranteed teardown
  for (let i = 0; i < renderCount; i++) {
    if (unsubscribe) unsubscribe()
    const handler = (evt: number) => onEvent(evt)
    bus.on(channel, handler)
    unsubscribe = () => bus.off(channel, handler)
  }

  return {
    activeListeners: bus.count(channel),
    leaked: bus.count(channel) > 1,
    cleanup: () => {
      if (unsubscribe) {
        unsubscribe()
        unsubscribe = null
      }
    },
  }
}`,
      },
      {
        path: 'src/hooks/socketPool.ts',
        name: 'socketPool.ts',
        language: 'typescript',
        role: 'dependency',
        summary: 'Shared ref-counted socket pool with bounded listener warning threshold.',
        buggyCode: `export class EventBus {
  listeners = new Map<string, Function[]>()
  on(ch: string, fn: Function) {
    const arr = this.listeners.get(ch) ?? []
    arr.push(fn)
    this.listeners.set(ch, arr)
  }
  count(ch: string) { return (this.listeners.get(ch) ?? []).length }
}`,
        fixedCode: `export class EventBus {
  listeners = new Map<string, Set<Function>>()
  on(ch: string, fn: Function) {
    const set = this.listeners.get(ch) ?? new Set()
    set.add(fn)
    this.listeners.set(ch, set)
  }
  off(ch: string, fn: Function) {
    this.listeners.get(ch)?.delete(fn)
  }
  count(ch: string) { return this.listeners.get(ch)?.size ?? 0 }
}`,
      },
      {
        path: 'tests/feed.test.tsx',
        name: 'feed.test.tsx',
        language: 'tsx',
        role: 'test',
        summary: 'Validates zero listener leak and single event dispatch across 50 re-renders.',
        buggyCode: `// Heap & subscription assertions:
// 1. Subscribes cleanly on initial mount
// 2. Keeps exactly 1 listener after 50 consecutive re-renders
// 3. Dispatches incoming event exactly once (no fan-out storm)
// 4. Releases all listeners on component unmount
// 5. Handles rapid channel switch without zombie callbacks`,
        fixedCode: `// All 5/5 memory & render-stability checks PASSED`,
      },
    ],
    graphNodes: [
      { id: 'ui', label: 'LiveOrdersPanel', sublabel: 'pages/Orders.tsx', x: 95, y: 125, kind: 'entry' },
      { id: 'hook', label: 'useRealtimeFeed', sublabel: 'useRealtimeFeed.tsx', x: 280, y: 125, kind: 'bug', filePath: 'src/hooks/useRealtimeFeed.tsx' },
      { id: 'pool', label: 'EventBus', sublabel: 'socketPool.ts', x: 480, y: 125, kind: 'store', filePath: 'src/hooks/socketPool.ts' },
      { id: 'tests', label: 'feed.test.tsx', sublabel: '5 heap checks', x: 660, y: 125, kind: 'test', filePath: 'tests/feed.test.tsx' },
    ],
    graphEdges: [
      { from: 'ui', to: 'hook', label: '50× render', faultPath: true },
      { from: 'hook', to: 'pool', label: 'no cleanup()', faultPath: true },
      { from: 'pool', to: 'tests', label: 'heap Δ +1.8GB', faultPath: true },
    ],
    thoughts: [
      {
        stage: 'detect',
        kind: 'analysis',
        title: 'Detected unbounded listener fan-out',
        body: 'Heap snapshot shows 412 active closures pinned to the same channel reference after rapid UI re-renders.',
        confidence: 0.93,
        tokens: 1840,
      },
      {
        stage: 'localize',
        kind: 'analysis',
        title: 'Missing teardown + Set deduplication',
        body: '`mountFeedSubscription()` appends anonymous listeners on every render cycle without deregistering the prior handler. `EventBus` lacked an `.off()` API.',
        confidence: 0.97,
        tokens: 2670,
      },
      {
        stage: 'root_cause',
        kind: 'hypothesis',
        title: 'Quadratic message amplification confirmed',
        body: 'Every re-render multiplied incoming telemetry callbacks, causing exponential state updates and triggering `MaxUpdateDepthExceeded`.',
        confidence: 0.96,
        tokens: 2940,
      },
      {
        stage: 'synthesize',
        kind: 'patch',
        title: 'Added deterministic unsubscribe lifecycle',
        body: 'Tracked active unsubscribe handle, replaced array storage with `Set<Function>`, added `off(ch, fn)`, and returned explicit `cleanup()` hook.',
        confidence: 0.98,
        tokens: 4120,
      },
      {
        stage: 'verify',
        kind: 'verification',
        title: 'Memory flatlined at 1 active listener',
        body: 'Ran 50-render stress simulation in sandbox: listeners dropped from 50 → 1, duplicate dispatches 50 → 1, unmount residual listeners 0.',
        confidence: 0.99,
        tokens: 2110,
      },
      {
        stage: 'auto_pr',
        kind: 'verification',
        title: 'Drafted performance PR with heap benchmark',
        body: 'Generated branch `astraheal/fix-feed-listener-leak` with before/after memory chart summary and zero API regressions.',
        confidence: 0.99,
        tokens: 1180,
      },
    ],
    pullRequest: {
      branch: 'astraheal/fix-feed-listener-leak',
      title: 'perf(realtime): teardown stale feed subscriptions and deduplicate EventBus',
      commitMessage: 'perf(realtime): fix infinite re-render & listener leak (CWE-401)',
      severity: 'HIGH',
      riskScore: 11,
      confidence: 98.9,
      filesChanged: 2,
      insertions: 28,
      deletions: 9,
      rootCause:
        'Each component render registered a fresh anonymous listener without removing the prior callback, causing O(N) listener accumulation and cascading duplicate state updates.',
      fixStrategy:
        'Introduced deterministic unsubscribe teardown before re-subscription, exposed `cleanup()` for unmount lifecycle, and upgraded `EventBus` internal registry to `Set<Function>` with `.off()`.',
      verificationNotes: [
        'All 5/5 heap & fan-out checks pass across 50 consecutive re-renders',
        'Single incoming event now invokes handler exactly 1× instead of 50×',
        'Zero zombie listeners remain after unmount',
      ],
      regressionRisk: 'LOW',
    },
  },
]
