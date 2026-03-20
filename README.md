# Agent Subagent Patterns — TypeScript

Learn all 5 ways to trigger subagents in the Claude ecosystem, each explained with a real-world analogy.

## Setup

```bash
npm install
cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY
```

## Run the Examples

```bash
npm run 01:phone-a-friend       # Tool-Use Subagent
npm run 02:assembly-line        # Sequential Pipeline
npm run 03:research-team        # Parallel Fan-Out
npm run 04:corporate-hierarchy  # Hierarchical / Recursive
npm run 05:staffing-agency      # Agent SDK Declarative
```

---

## The 5 Patterns

### Pattern 1 — Phone-a-Friend (Tool-Use Subagent)

**Analogy:** You're a game-show contestant. When you're stuck, you can "Phone a Friend" — call a specific expert who knows that domain deeply.

**How it works:** The main agent has tools. Each tool function internally makes a new Claude API call with a specialized system prompt. That new call **is** the subagent.

```
Main Agent
  ├── [tool: ask_security_expert]   → new Claude call (security system prompt)
  ├── [tool: ask_performance_expert] → new Claude call (perf system prompt)
  └── [tool: ask_style_expert]       → new Claude call (style system prompt)
```

**Use when:** Distinct domains of expertise; you want the main agent to decide *when* to call a specialist.

---

### Pattern 2 — Assembly Line (Sequential Pipeline)

**Analogy:** A car factory. Each station does one job and passes the work to the next. The car gets more complete at every step.

**How it works:** You chain Claude calls in code. The output of call #1 becomes the input of call #2. Each call has a focused system prompt for its role.

```
topic → researchAgent() → writerAgent() → editorAgent() → formatterAgent()
          (facts)           (draft)         (polished)       (HTML)
```

**Use when:** Tasks with clear linear stages; each stage needs different expertise; earlier stages must finish before later ones begin.

---

### Pattern 3 — Research Team (Parallel Fan-Out)

**Analogy:** A research team splits a big report. Each researcher works on their section simultaneously. The manager compiles everything when everyone is done.

**How it works:** `Promise.all()` fires multiple Claude API calls at the same time. They run concurrently and return together.

```
topic ──┬──► historyExpert()   ─┐
        ├──► techExpert()      ─┼──► compilerAgent() → final report
        └──► economyExpert()   ─┘

⚡ All 3 run simultaneously — ~3x faster than sequential
```

**Use when:** Independent subtasks (no subtask needs another's output); speed matters; processing a list of items.

---

### Pattern 4 — Corporate Hierarchy (Hierarchical / Recursive)

**Analogy:** A corporate org chart. The CEO breaks the vision into projects, VPs break projects into tasks, managers execute tasks.

**How it works:** A Claude call whose job is to decompose its task into subtasks and recursively delegate them. Recursion stops when tasks are small enough to answer directly.

```
CEO: "Build a weather app"
  ├── VP: "Design the UI"
  │     ├── Manager: "Design the search bar"
  │     └── Manager: "Design the forecast card"
  ├── VP: "Build the backend"
  │     ├── Manager: "Set up the API route"
  │     └── Manager: "Connect to weather API"
  └── VP: "Write documentation"
```

**Use when:** Very large tasks that need decomposition; you don't know the steps in advance; planning + execution systems.

---

### Pattern 5 — Staffing Agency (Agent SDK Declarative)

**Analogy:** A staffing agency with a roster of specialists. The hiring manager (Claude) browses the catalog and dispatches the right expert for each job.

**How it works:** Using `@anthropic-ai/claude-agent-sdk`, you declare a catalog of named agents in the `agents` option. Add `"Agent"` to `allowedTools` and Claude itself decides when to call them. The SDK handles spawning and managing the subagent session.

```typescript
query({
  prompt: "Review this code...",
  options: {
    allowedTools: ["Agent"],         // gives Claude access to spawn subagents
    agents: {
      "code-reviewer": { ... },      // subagent definitions (the catalog)
      "bug-finder":    { ... },
      "refactor-expert": { ... },
    }
  }
})
```

**Difference from Pattern 1:** The AI decides which agent to call (not your code). Subagents can use built-in tools (Read, Write, Bash, etc.). Requires Claude Code CLI.

**Use when:** Building agentic apps with the Agent SDK; subagents need file/shell/web access; you want Claude to autonomously pick the right specialist.

> **Note:** Requires Claude Code CLI — install with: `npm install -g @anthropic-ai/claude-code`

---

## Key Insight

A "subagent" is always just another Claude API call. What varies is:

| | Who triggers it | When |
|---|---|---|
| Pattern 1 | Your tool function (called by Claude) | On demand, per tool call |
| Pattern 2 | Your code | Sequentially, one after another |
| Pattern 3 | Your code (`Promise.all`) | All at once, in parallel |
| Pattern 4 | Recursively (agent calls itself) | As needed, depth-first |
| Pattern 5 | Claude via the `Agent` tool | Autonomously, Claude decides |

## Model Strategy

| Role | Model | Why |
|---|---|---|
| Orchestrator / CEO | `claude-opus-4-6` | Needs best judgment for high-level decisions |
| Subagents / specialists | `claude-haiku-4-5` | Fast and cheap for focused, scoped tasks |
