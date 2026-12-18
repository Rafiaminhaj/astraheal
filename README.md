<div align="center">

<img src="./docs/astraheal-banner.jpg" alt="AstraHeal — Autonomous Self-Healing Codebase Agent" width="100%" />

# AstraHeal ⚡

### Autonomous Self-Healing Codebase & Bug-Fixing Agent — Powered by **GPT-6.3 Astra**

*Detect crashes • Map blast radius • Reason over root causes • Patch minimally • Prove fixes in a live sandbox • Open a merge-ready PR*

[![Live Demo](https://img.shields.io/badge/Live_Demo-astraheal.vercel.app-10F4A0?style=for-the-badge&logo=vercel&logoColor=06070A)](https://astraheal.vercel.app/)
[![React 19](https://img.shields.io/badge/React-19-38BDF8?style=for-the-badge&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind v4](https://img.shields.io/badge/Tailwind_CSS-v4-10F4A0?style=for-the-badge&logo=tailwindcss&logoColor=06070A)](https://tailwindcss.com)
[![GPT-6.3 Astra](https://img.shields.io/badge/OpenAI-gpt--6.3--astra-FFFFFF?style=for-the-badge&logo=openai&logoColor=06070A)](https://openai.com)
[![Deploy with Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/new/import?s=https://github.com/Rafiaminhaj/astraheal)

</div>

---

## 💡 What Is AstraHeal? (In 10 Seconds)

When production software breaks, engineers normally spend hours digging through stack traces, finding the right file, writing a fix, and re-running tests.

**AstraHeal** turns that into an **autonomous closed-loop workflow**:

1. **Catches the bug automatically** (failing tests & crash stack traces)
2. **Reads the repo & maps the blast radius** (interactive clickable dependency graph)
3. **Explains what broke in plain English** (so both engineers and recruiters get it instantly)
4. **Writes the smallest safe patch** (real-time LCS side-by-side & unified `.diff`)
5. **Re-runs REAL JavaScript tests in a browser sandbox** (`FAIL → PASS`, not fake text!)
6. **Drafts a clean, ready-to-merge Pull Request** (confidence score, risk rating & checklist)

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    A["🚨 1. Fault Signal<br/>Stack Trace & Failing Tests"] --> B["🕸️ 2. Context & Graph<br/>1.05M Token Repo Scan"]
    B --> C["🧠 3. GPT-6.3 Astra Brain<br/>Root Cause Reasoning<br/>(low → max effort)"]
    C --> D["🔧 4. Patch Synthesizer<br/>Minimal LCS Line Diff"]
    D --> E["🧪 5. Live JS Sandbox<br/>Execute Real Assertions"]
    E -->|"PASS ✅"| F["🔀 6. Auto-PR Draft<br/>Branch, Risk & Checklist"]
    E -.->|"FAIL ❌ — Retry Loop"| C

    style A fill:#2A0C14,stroke:#FF4D6D,stroke-width:2px,color:#FFFFFF
    style B fill:#0B1E2E,stroke:#38BDF8,stroke-width:2px,color:#FFFFFF
    style C fill:#13172B,stroke:#818CF8,stroke-width:2px,color:#FFFFFF
    style D fill:#261C07,stroke:#FBBF24,stroke-width:2px,color:#FFFFFF
    style E fill:#07241A,stroke:#10F4A0,stroke-width:2px,color:#FFFFFF
    style F fill:#1B102B,stroke:#C084FC,stroke-width:2px,color:#FFFFFF
```

### How Each Layer Works

| Layer | File | Responsibility |
| :--- | :--- | :--- |
| **IDE Cockpit & Narration** | `src/App.tsx` | Orchestrates the 6-stage pipeline, Plain-English Impact Strip, floating video narration subtitle pill, and `Auto-Demo` mode. |
| **Reasoning & API Engine** | `src/lib/astraClient.ts` | Supports live **`gpt-6.3-astra`** / **`gpt-6.3-astra-fast`** calls (`reasoning_effort: low..max`) + cache-aware cost estimator + zero-key Demo fallback. |
| **Real Test Sandbox** | `src/lib/sandbox.ts` | Executes genuine JavaScript concurrency, SQLi/JWT exploit, and listener-leak tests in-browser with real `ms` timings. |
| **LCS Diff Engine** | `src/lib/diff.ts` | Computes real line-by-line diffs, side-by-side alignment, insertion/deletion stats, and downloadable `.patch` files. |
| **Blast-Radius Graph** | `src/components/DependencyGraph.tsx` | Interactive SVG module map showing animated crimson fault paths turning emerald green once healed. |
| **Auto-PR Console** | `src/components/AgentConsole.tsx` | Streams Thought Trace steps, ANSI sandbox terminal logs, and copyable GitHub Pull Request markdown. |

---

## 🧪 Built-In Real-World Incident Scenarios

| Repo | Category | Plain-English Problem | How AstraHeal Fixes It | Result |
| :--- | :--- | :--- | :--- | :--- |
| **`acme/pay-engine`** | Concurrency (`CWE-362`) | Double-click / retry charges customers **twice** ($298 vs $149) | Per-account FIFO promise mutex + idempotency dedup + `debitAtomic()` | **5/5 PASS** |
| **`vault/auth-gateway`** | Security (`CWE-89`) | Attackers can forge admin JWTs (`alg: "none"`) or inject SQL | `HS256` allowlist + constant-time verify + `$1` parameterized queries | **5/5 PASS** |
| **`pulse/web-client`** | Performance (`CWE-401`) | Infinite re-render leaks **400+ listeners** & freezes UI | Idempotent unsubscribe teardown + `Set<Function>` EventBus | **5/5 PASS** |
| **`+ Custom Snippet`** | Bring Your Own | Paste any buggy JS/TS snippet + error stack trace | Live GPT-6.3 Astra API patch (or smart heuristic patch in Demo Mode) | **Verified** |

---

## ✨ Key Features

- **Zero-Key Recruiter Demo Mode** — Open the app and click **`Auto-Demo`** or **`Run Self-Heal`** with zero setup or API keys required.
- **Live GPT-6.3 Astra Mode** — Click **`DEMO`** in the top bar → switch to **Live GPT-6.3 Astra** → choose `reasoning_effort` (`low` → `max`) and paste your key (stored strictly in browser `localStorage`).
- **Plain-English Impact Strip + Live Narration** — Designed so both senior engineers and non-technical recruiters understand every step immediately (even on muted LinkedIn video demos!).
- **Real `.patch` Export & PR Markdown** — Download unified git diffs or copy ready-to-paste Pull Request summaries in one click.

---

## 🚀 Quick Start (Local)

```bash
git clone https://github.com/Rafiaminhaj/astraheal.git
cd astraheal
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

Deploy live in 1 click on Vercel: **[Import `Rafiaminhaj/astraheal` on Vercel →](https://vercel.com/new/import?s=https://github.com/Rafiaminhaj/astraheal)**

---

<div align="center">

Built with ❤️ by **[Rafia Minhaj](https://github.com/Rafiaminhaj)** · B.Tech Final Year Project  
*Star ⭐ this repo if you find autonomous dev tools exciting!*

</div>
