# AstraHeal ⚡ — Autonomous Self-Healing Codebase Agent

> **Powered by OpenAI GPT-6.3 Astra (`gpt-6.3-astra`)**  
> Closed-loop debugging IDE that **detects failures, maps blast radius, reasons over root causes, synthesizes minimal LCS patches, executes real sandbox assertions, and drafts ready-to-merge Pull Requests.**

---

## ✨ Why This Project Stands Out

Unlike basic single-shot AI chat wrappers, **AstraHeal** demonstrates a production-style autonomous engineering loop:

- **6-Stage Autonomous Pipeline** — `Detect → Localize → Root Cause → Synthesize Patch → Verify Sandbox → Auto-PR` with animated progress & per-stage latency.
- **Real Browser Test Sandbox** — Genuinely executes JavaScript concurrency, SQLi/JWT exploit, and WebSocket listener-leak assertions in-browser (`FAIL → PATCH → PASS` with real `ms` timings).
- **Interactive Dependency & Blast-Radius Graph** — Clickable SVG module graph showing animated fault paths that turn emerald green once verified.
- **LCS Side-by-Side & Unified Diff Viewer** — Real-time computed line diffs with syntax highlighting, laser healing scan animation, clipboard copy, and `.patch` export.
- **GPT-6.3 Astra Integration + Zero-Key Demo Engine** — Supports live `gpt-6.3-astra` / `gpt-6.3-astra-fast` API calls with configurable `reasoning_effort` (`low | medium | high | xhigh | max`), PLUS a zero-key Demo Engine so recruiters can explore instantly.
- **Custom Code Upload** — Paste any buggy JS/TS snippet and stack trace to analyze and patch it live.
- **Auto-Demo & LinkedIn Post Kit** — One-click `Auto-Demo` mode built specifically for crisp 25–30 second LinkedIn demo recordings.

---

## 🧪 Built-In Real-World Incident Scenarios

1. **`acme/pay-engine` (CRITICAL · CWE-362)** — Concurrent Double-Charge TOCTOU Race Condition (`withAccountLock` + idempotency dedup + `debitAtomic`).
2. **`vault/auth-gateway` (CRITICAL · CWE-89 / CWE-347)** — SQL Injection + Unsigned `alg: "none"` JWT Auth Bypass (HS256 allowlist + constant-time verify + `$1` parameterized queries).
3. **`pulse/web-client` (HIGH · CWE-401)** — React Infinite Re-Render & WebSocket Listener Memory Leak (idempotent teardown + `Set<Function>` EventBus).
4. **Custom Upload** — Bring your own buggy code + error stack trace!

---

## 🚀 Run Locally

```bash
npm install
npm run dev
```

Build for production (ready for **Vercel / Netlify / Cloudflare Pages**):

```bash
npm run build
```

---

## 🔑 Enabling Live GPT-6.3 Astra API Mode

1. Click the **`DEMO`** badge in the top header.
2. Switch to **Live GPT-6.3 Astra**.
3. Pick `gpt-6.3-astra` or `gpt-6.3-astra-fast` and your `reasoning_effort` (`low` → `max`).
4. Paste your OpenAI API key (`sk-...`) — it is stored **only** in your browser's `localStorage` and never committed to git.

---

## 🛠️ Tech Stack

- **React 19** + **TypeScript**
- **Vite 6** + **Tailwind CSS v4**
- **Framer Motion** (micro-interactions, layout springs, laser scan)
- **Lucide Icons**
- **OpenAI GPT-6.3 Astra** (`gpt-6.3-astra`)

---

Built as a **B.Tech Final Year** flagship portfolio project. Feedback & PRs welcome!
