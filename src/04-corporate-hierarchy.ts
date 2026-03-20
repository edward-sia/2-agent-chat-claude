import "dotenv/config";

/**
 * PATTERN 4: Hierarchical / Recursive — "The Corporate Hierarchy"
 *
 * ANALOGY: A corporate org chart.
 * The CEO (top agent) breaks a big goal into projects.
 * Each VP (mid-level agent) breaks their project into tasks.
 * Each Manager (leaf agent) executes a single task.
 *
 *           CEO Agent: "Build a Todo App"
 *                │
 *      ┌─────────┼─────────┐
 *      ▼         ▼         ▼
 *   VP: Backend  VP: Frontend  VP: Docs
 *      │         │              │
 *   ┌──┴──┐    ┌─┴──┐        ┌─┴──┐
 *   │     │    │    │        │    │
 * Mgr:  Mgr:  Mgr: Mgr:   Mgr:  Mgr:
 * API  DB    UI   CSS     API  User
 *
 * HOW IT WORKS:
 *   - Top agent decides HOW to decompose a big task
 *   - It spawns sub-agents for each piece (this is RECURSIVE)
 *   - Sub-agents can further decompose their piece
 *   - Leaf agents do the actual work (shortest Claude calls)
 *   - Results bubble back up through the hierarchy
 *
 * KEY INSIGHT: Each level of the hierarchy is just a Claude call
 * whose JOB is to break down work and delegate it.
 * The recursion stops when tasks are small enough to answer directly.
 *
 * WHEN TO USE:
 *   - Very large, complex tasks that need decomposition
 *   - Tasks with natural sub-problems (build X → design + code + test)
 *   - When you don't know in advance how many steps are needed
 *   - Planning and execution systems
 */

import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

// ─────────────────────────────────────────────
// RECURSIVE AGENT: Can break tasks into subtasks
// or answer directly if the task is small enough
// ─────────────────────────────────────────────

interface TaskResult {
  task: string;
  result: string;
  subtasks?: TaskResult[];
}

// This function calls itself recursively through the hierarchy
async function hierarchicalAgent(
  task: string,
  level: number = 0,
  maxDepth: number = 2
): Promise<TaskResult> {
  const indent = "  ".repeat(level);
  const levelName = ["CEO", "VP", "Manager", "Worker"][Math.min(level, 3)];
  const emoji = ["👔", "🏢", "👩‍💼", "⚙️"][Math.min(level, 3)];

  console.log(`${indent}${emoji} [${levelName}] Working on: "${task}"`);

  if (level >= maxDepth) {
    // LEAF NODE: Execute the task directly (no more delegation)
    const response = await client.messages.create({
      model: "claude-haiku-4-5", // leaves use cheap model
      max_tokens: 300,
      system: `You are a specialist worker. Complete the specific task given to you concisely.
Return ONLY the result of the task, in 2-3 sentences.`,
      messages: [{ role: "user", content: task }],
    });
    const result = response.content[0].type === "text" ? response.content[0].text : "";
    console.log(`${indent}  ✓ Direct result: ${result.substring(0, 60)}...`);
    return { task, result };
  }

  // BRANCH NODE: Decide whether to delegate or handle directly
  const response = await client.messages.create({
    model: level === 0 ? "claude-opus-4-6" : "claude-haiku-4-5", // CEO gets best model
    max_tokens: 512,
    system: `You are a ${levelName} who breaks complex tasks into 2-3 subtasks.
For each task you receive, respond with EITHER:
  A) A JSON array of 2-3 subtask strings if the task is complex: ["subtask1", "subtask2", "subtask3"]
  B) A direct answer string if the task is simple enough to answer directly

Rules:
- Always respond with ONLY valid JSON (array or string)
- Subtasks should be specific and independent
- If the task is already specific/small, answer it directly as a string`,
    messages: [{ role: "user", content: `Task: ${task}` }],
  });

  const rawResponse = response.content[0].type === "text" ? response.content[0].text.trim() : "[]";

  let parsed: string | string[];
  try {
    parsed = JSON.parse(rawResponse);
  } catch {
    // If parsing fails, treat as direct answer
    parsed = rawResponse;
  }

  if (typeof parsed === "string") {
    // Direct answer (task was simple enough)
    console.log(`${indent}  ✓ Direct result: ${parsed.substring(0, 60)}...`);
    return { task, result: parsed };
  }

  // Recursively delegate subtasks to next level agents
  const subtasks = parsed as string[];
  console.log(`${indent}  📋 Delegating ${subtasks.length} subtasks to ${["VP", "Manager", "Worker"][Math.min(level, 2)]}s...`);

  const subtaskResults = await Promise.all(
    subtasks.map((subtask) => hierarchicalAgent(subtask, level + 1, maxDepth))
  );

  // Summarize all subtask results at this level
  const summaryResponse = await client.messages.create({
    model: level === 0 ? "claude-opus-4-6" : "claude-haiku-4-5",
    max_tokens: 400,
    system: `You are a ${levelName}. Summarize the results from your team into one cohesive answer.
Be concise. Return only the summary.`,
    messages: [{
      role: "user",
      content: `Task: ${task}\n\nTeam results:\n${subtaskResults.map((r, i) => `${i + 1}. ${r.task}: ${r.result}`).join("\n")}`,
    }],
  });

  const summary = summaryResponse.content[0].type === "text" ? summaryResponse.content[0].text : "";
  console.log(`${indent}  📊 [${levelName}] Summary ready`);

  return { task, result: summary, subtasks: subtaskResults };
}

// ─────────────────────────────────────────────
// DISPLAY: Render the hierarchy tree
// ─────────────────────────────────────────────

function printHierarchy(result: TaskResult, level: number = 0): void {
  const indent = "  ".repeat(level);
  const connector = level === 0 ? "" : "└─ ";
  console.log(`${indent}${connector}📌 Task: ${result.task}`);
  console.log(`${indent}   💬 Result: ${result.result.substring(0, 100)}...`);
  if (result.subtasks) {
    for (const subtask of result.subtasks) {
      printHierarchy(subtask, level + 1);
    }
  }
}

async function main() {
  const bigTask = "Plan and design a simple weather app";

  console.log("🏢 PATTERN 4: Corporate Hierarchy (Hierarchical Agents)");
  console.log("─".repeat(60));
  console.log(`Top-level task: "${bigTask}"`);
  console.log("Max depth: CEO → VP → Manager (3 levels)\n");

  const result = await hierarchicalAgent(bigTask, 0, 2);

  console.log("\n📊 HIERARCHY TREE (completed work):");
  console.log("─".repeat(40));
  printHierarchy(result);

  console.log("\n🎯 FINAL CEO SUMMARY:");
  console.log(result.result);
}

main().catch(console.error);
