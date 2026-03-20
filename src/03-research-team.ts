import "dotenv/config";

/**
 * PATTERN 3: Parallel Fan-Out — "The Research Team"
 *
 * ANALOGY: A research team writing a comprehensive report.
 * Instead of one person doing everything sequentially, the manager
 * splits the work among specialists who all work SIMULTANEOUSLY.
 * When everyone is done, the manager compiles the findings.
 *
 *                    ┌─────────────────────────────┐
 *                    │   Manager (Orchestrator)     │
 *                    └──────────────┬──────────────┘
 *               ┌───────────────────┼───────────────────┐
 *               │                   │                   │
 *               ▼                   ▼                   ▼
 *        [History Expert]   [Tech Expert]    [Economy Expert]
 *               │                   │                   │
 *               └───────────────────┼───────────────────┘
 *                                   │  (all run in parallel)
 *                                   ▼
 *                          [Compiler Agent]
 *                         (combines all results)
 *
 * HOW IT WORKS:
 *   - Use Promise.all() to fire multiple Claude calls simultaneously
 *   - Each subagent works independently with no knowledge of others
 *   - All results arrive together when the slowest one finishes
 *   - A final agent (or your code) combines the parallel results
 *
 * KEY INSIGHT: Promise.all() is your "fan-out" mechanism.
 * Parallel calls are limited only by your API rate limits.
 * This is dramatically faster than sequential for independent tasks.
 *
 * PERFORMANCE: 3 sequential calls might take 9s, but in parallel ≈ 3s.
 *
 * WHEN TO USE:
 *   - Independent subtasks (no subtask needs another's output)
 *   - Same topic, different angles (history, tech, economy of Bitcoin)
 *   - Processing multiple items from a list (summarize 10 articles)
 *   - Speed is important and tasks are truly independent
 */

import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

// ─────────────────────────────────────────────
// PARALLEL SUBAGENTS: Each is a specialized researcher
// These run simultaneously — they don't wait for each other
// ─────────────────────────────────────────────

async function historyExpert(topic: string): Promise<{ domain: string; findings: string }> {
  console.log("  📚 [History Expert] Starting research...");
  const start = Date.now();
  const response = await client.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 400,
    system: "You are a history expert. Give 3 key historical facts about the topic. Bullet points only.",
    messages: [{ role: "user", content: `Historical perspective on: ${topic}` }],
  });
  const elapsed = ((Date.now() - start) / 1000).toFixed(1);
  console.log(`  ✓ [History Expert] Done in ${elapsed}s`);
  return {
    domain: "History",
    findings: response.content[0].type === "text" ? response.content[0].text : "",
  };
}

async function techExpert(topic: string): Promise<{ domain: string; findings: string }> {
  console.log("  💻 [Tech Expert] Starting research...");
  const start = Date.now();
  const response = await client.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 400,
    system: "You are a technology expert. Give 3 key technical facts about the topic. Bullet points only.",
    messages: [{ role: "user", content: `Technical perspective on: ${topic}` }],
  });
  const elapsed = ((Date.now() - start) / 1000).toFixed(1);
  console.log(`  ✓ [Tech Expert] Done in ${elapsed}s`);
  return {
    domain: "Technology",
    findings: response.content[0].type === "text" ? response.content[0].text : "",
  };
}

async function economyExpert(topic: string): Promise<{ domain: string; findings: string }> {
  console.log("  💰 [Economy Expert] Starting research...");
  const start = Date.now();
  const response = await client.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 400,
    system: "You are an economics expert. Give 3 key economic facts about the topic. Bullet points only.",
    messages: [{ role: "user", content: `Economic perspective on: ${topic}` }],
  });
  const elapsed = ((Date.now() - start) / 1000).toFixed(1);
  console.log(`  ✓ [Economy Expert] Done in ${elapsed}s`);
  return {
    domain: "Economics",
    findings: response.content[0].type === "text" ? response.content[0].text : "",
  };
}

// ─────────────────────────────────────────────
// COMPILER AGENT: Synthesizes all parallel findings
// ─────────────────────────────────────────────

async function compilerAgent(
  topic: string,
  sections: Array<{ domain: string; findings: string }>
): Promise<string> {
  console.log("\n🔀 [Compiler Agent] Synthesizing all findings...");

  const combinedFindings = sections
    .map((s) => `## ${s.domain}\n${s.findings}`)
    .join("\n\n");

  const response = await client.messages.create({
    model: "claude-opus-4-6", // use best model for final synthesis
    max_tokens: 1024,
    system: `You are a report compiler. Synthesize findings from multiple expert domains into a
cohesive executive summary. Be concise but comprehensive. Include insights from ALL domains.`,
    messages: [{
      role: "user",
      content: `Topic: "${topic}"\n\nExpert findings to synthesize:\n\n${combinedFindings}`,
    }],
  });
  return response.content[0].type === "text" ? response.content[0].text : "";
}

async function main() {
  const topic = "The Internet";

  console.log("🔬 PATTERN 3: Research Team (Parallel Fan-Out)");
  console.log("─".repeat(60));
  console.log(`Topic: "${topic}"\n`);
  console.log("🚀 Launching all 3 experts SIMULTANEOUSLY...\n");

  const startTime = Date.now();

  // KEY: Promise.all fires ALL three subagents at the same time!
  // All three Claude API calls are in-flight simultaneously.
  const [history, tech, economy] = await Promise.all([
    historyExpert(topic),
    techExpert(topic),
    economyExpert(topic),
  ]);

  const parallelTime = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n⚡ All 3 experts finished in ${parallelTime}s (parallel!)`);

  // Compile all findings into one report
  const report = await compilerAgent(topic, [history, tech, economy]);

  console.log("\n📊 EXECUTIVE REPORT:");
  console.log("─".repeat(40));
  console.log(report);

  console.log(`\n✅ Total time: ${((Date.now() - startTime) / 1000).toFixed(1)}s`);
  console.log("   (Sequential would have taken ~3x longer)");
}

main().catch(console.error);
