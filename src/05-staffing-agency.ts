import "dotenv/config";

/**
 * PATTERN 5: Agent SDK Declarative — "The Staffing Agency"
 *
 * ANALOGY: A staffing agency that has a roster of specialists.
 * The hiring manager (Claude) can look at the agency's catalog
 * and pick the right specialist for each task.
 * The specialist then gets dispatched to do the job.
 *
 *   Your App
 *      │
 *      ▼
 *   query() ──▶ Main Claude (manager with tool access)
 *                    │
 *                    │  "I need a code reviewer for this"
 *                    ▼
 *              [Agent Tool] ──▶ Staffing Agency Catalog
 *                                   │
 *                         ┌─────────┼─────────┐
 *                         ▼         ▼         ▼
 *                   "code-reviewer" "writer"  "debugger"
 *                   (spawned on     (spawned   (spawned
 *                    demand)         on demand)  on demand)
 *
 * HOW IT WORKS (Agent SDK specific):
 *   1. Define "agents" in the options — this is the catalog
 *   2. Include "Agent" in allowedTools — gives Claude access to spawn agents
 *   3. When Claude decides it needs specialist help, it calls the Agent tool
 *   4. The SDK spawns a NEW Claude session with the subagent's config
 *   5. The subagent runs to completion and reports back
 *
 * KEY DIFFERENCES from Pattern 1 (Phone-a-Friend):
 *   - Agents are DECLARED in config (not coded as tool functions)
 *   - Claude DECIDES which agent to call (not you via a tool function)
 *   - The Agent SDK handles spawning and managing the subagent session
 *   - Subagents can use their OWN tools (e.g., Read, Grep, Write)
 *
 * WHEN TO USE:
 *   - Building with the Claude Agent SDK (Claude Code-style apps)
 *   - When subagents need access to files, shell, web, etc.
 *   - When you want Claude to autonomously decide which specialist to use
 *   - Agentic coding assistants, autonomous research tools
 *
 * REQUIRES: Claude Code CLI (claude) to be installed
 */

import { query } from "@anthropic-ai/claude-agent-sdk";

async function main() {
  console.log("🏢 PATTERN 5: Agent SDK Declarative (Staffing Agency)");
  console.log("─".repeat(60));
  console.log("Using @anthropic-ai/claude-agent-sdk\n");

  // STAFFING AGENCY CATALOG: Define all available specialist agents
  const specialistCatalog = {
    "code-reviewer": {
      description: "Expert code reviewer specializing in TypeScript/JavaScript. Reviews for bugs, security, and best practices.",
      prompt: "You are a senior code reviewer. Analyze code thoroughly and provide actionable feedback. Focus on: correctness, security vulnerabilities, performance, and TypeScript best practices.",
      tools: ["Read", "Glob", "Grep"], // subagent's own tools
    },
    "bug-finder": {
      description: "Specialist in finding and explaining bugs. Great at tracing logic errors and edge cases.",
      prompt: "You are a debugging expert. When given code, trace through the logic carefully to find bugs, explain why they occur, and suggest fixes.",
      tools: ["Read", "Grep"],
    },
    "refactor-expert": {
      description: "Expert in code refactoring and improving code structure, readability, and maintainability.",
      prompt: "You are a refactoring expert. Suggest concrete improvements to make code cleaner, more maintainable, and following SOLID principles.",
      tools: ["Read", "Glob"],
    },
  };

  const userRequest = `
I have some TypeScript code I'd like you to analyze. Here it is:

\`\`\`typescript
function fetchUserData(id: any) {
  const url = "http://api.example.com/users/" + id;
  fetch(url).then(res => {
    if (res.ok) {
      res.json().then(data => {
        console.log(data);
        return data;
      });
    }
  });
}

function saveToDatabase(user) {
  const sql = "INSERT INTO users VALUES ('" + user.name + "', '" + user.email + "')";
  db.run(sql);
}
\`\`\`

Please use your specialist agents to:
1. Review the code quality
2. Find any bugs or issues

Then give me a comprehensive report.
`;

  console.log("📋 Task: Code analysis with specialist agents\n");
  console.log("🗂️  Available specialists:", Object.keys(specialistCatalog).join(", "));
  console.log("\n🚀 Starting main agent (it will decide which specialists to call)...\n");

  // THE KEY CALL: query() with agents + "Agent" in allowedTools
  // This gives Claude the ability to spawn subagents from the catalog
  for await (const message of query({
    prompt: userRequest,
    options: {
      allowedTools: [
        "Agent", // CRITICAL: this enables the Agent tool for spawning subagents
      ],
      agents: specialistCatalog, // the staffing agency catalog
      maxTurns: 10, // safety limit
    },
  })) {
    // Handle different message types from the Agent SDK
    if ("result" in message) {
      // Final result message
      console.log("\n📊 FINAL REPORT from Main Agent:");
      console.log("─".repeat(40));
      console.log(message.result);
    } else if (message.type === "assistant") {
      // Main agent is thinking/working
      for (const block of message.message.content) {
        if (block.type === "text" && block.text.trim()) {
          console.log("🤔 Main agent:", block.text.substring(0, 100) + "...");
        }
        if (block.type === "tool_use" && block.name === "Agent") {
          const input = block.input as { agent_name?: string };
          console.log(`\n📞 Main agent calling specialist: "${input.agent_name || 'unknown'}"`);
        }
      }
    } else if (message.type === "system") {
      // System messages (init, etc.)
      if (message.subtype === "init") {
        console.log(`✅ Session started`);
      }
    }
  }
}

main().catch((error) => {
  if (error.message?.includes("claude") || error.message?.includes("CLI")) {
    console.error("\n⚠️  Agent SDK requires Claude Code CLI to be installed.");
    console.error("   Install: npm install -g @anthropic-ai/claude-code");
    console.error("   The other patterns (01-04) work without the CLI.\n");
  } else {
    console.error("Error:", error.message);
  }
});
