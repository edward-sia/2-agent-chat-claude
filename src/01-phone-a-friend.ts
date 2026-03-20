import "dotenv/config";

/**
 * PATTERN 1: Tool-Use Subagent — "Phone-a-Friend"
 *
 * ANALOGY: Think of "Who Wants to Be a Millionaire?"
 * The contestant (main agent) has lifelines. When stuck, they can
 * "Phone a Friend" — call a specific EXPERT (subagent) who knows that domain.
 *
 *   Main Agent (generalist)
 *       │
 *       ├──[tool: ask_security_expert]──▶ Security Claude (subagent)
 *       ├──[tool: ask_performance_expert]─▶ Performance Claude (subagent)
 *       └──[tool: ask_style_expert]───────▶ Style Claude (subagent)
 *
 * HOW IT WORKS:
 *   1. Main agent sees a task and decides it needs specialist knowledge
 *   2. It calls a tool (e.g., "ask_security_expert")
 *   3. That tool function makes a BRAND NEW Claude API call with a
 *      specialized system prompt — this IS the subagent
 *   4. The subagent's answer is returned as the tool result
 *   5. Main agent synthesizes all specialist input into a final answer
 *
 * KEY INSIGHT: The "subagent" is just another Claude call with a different
 * system prompt. The tool function is the bridge between agents.
 *
 * WHEN TO USE:
 *   - Distinct domains of expertise (security, legal, medical, etc.)
 *   - You want the MAIN agent to decide when and which specialist to call
 *   - Different specialists need very different system prompts
 */

import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

// ─────────────────────────────────────────────
// SUBAGENTS: Specialized Claude instances
// Each subagent has a focused system prompt making it an expert in one area
// ─────────────────────────────────────────────

async function securityExpert(code: string): Promise<string> {
  console.log("  📞 [Subagent: Security Expert] is analyzing...");
  const response = await client.messages.create({
    model: "claude-haiku-4-5", // subagents use cheaper/faster models
    max_tokens: 512,
    system: `You are a cybersecurity expert. Analyze code ONLY for security vulnerabilities.
Be concise. List only real security issues as bullet points. No fluff.`,
    messages: [{ role: "user", content: `Analyze for security issues:\n\`\`\`\n${code}\n\`\`\`` }],
  });
  return response.content[0].type === "text" ? response.content[0].text : "";
}

async function performanceExpert(code: string): Promise<string> {
  console.log("  📞 [Subagent: Performance Expert] is analyzing...");
  const response = await client.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 512,
    system: `You are a performance optimization expert. Analyze code ONLY for performance issues.
Be concise. List only real performance problems as bullet points. No fluff.`,
    messages: [{ role: "user", content: `Analyze for performance issues:\n\`\`\`\n${code}\n\`\`\`` }],
  });
  return response.content[0].type === "text" ? response.content[0].text : "";
}

async function styleExpert(code: string): Promise<string> {
  console.log("  📞 [Subagent: Style Expert] is analyzing...");
  const response = await client.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 512,
    system: `You are a code style and maintainability expert. Analyze code ONLY for style/readability issues.
Be concise. List only real style problems as bullet points. No fluff.`,
    messages: [{ role: "user", content: `Analyze for style issues:\n\`\`\`\n${code}\n\`\`\`` }],
  });
  return response.content[0].type === "text" ? response.content[0].text : "";
}

// ─────────────────────────────────────────────
// MAIN AGENT: Orchestrator with tools that bridge to subagents
// ─────────────────────────────────────────────

async function main() {
  const codeToReview = `
function login(username, password) {
  const query = "SELECT * FROM users WHERE username='" + username + "' AND password='" + password + "'";
  const result = db.query(query);

  for (let i = 0; i < result.length; i++) {
    for (let j = 0; j < result[i].permissions.length; j++) {
      if (result[i].permissions[j] === 'admin') return true;
    }
  }
  return false;
}`;

  console.log("🎯 PATTERN 1: Phone-a-Friend (Tool-Use Subagent)");
  console.log("─".repeat(60));
  console.log("Main agent receives code review task...\n");

  // Tools that the main agent can call — each internally creates a subagent
  const tools: Anthropic.Tool[] = [
    {
      name: "ask_security_expert",
      description: "Call a security specialist to analyze code for vulnerabilities like SQL injection, XSS, auth issues",
      input_schema: {
        type: "object" as const,
        properties: { code: { type: "string", description: "Code to analyze" } },
        required: ["code"],
      },
    },
    {
      name: "ask_performance_expert",
      description: "Call a performance specialist to find bottlenecks, inefficient loops, memory issues",
      input_schema: {
        type: "object" as const,
        properties: { code: { type: "string", description: "Code to analyze" } },
        required: ["code"],
      },
    },
    {
      name: "ask_style_expert",
      description: "Call a style specialist to find readability and maintainability issues",
      input_schema: {
        type: "object" as const,
        properties: { code: { type: "string", description: "Code to analyze" } },
        required: ["code"],
      },
    },
  ];

  let messages: Anthropic.MessageParam[] = [
    {
      role: "user",
      content: `Please do a thorough code review of this function. Use your specialist tools to get expert opinions, then summarize all findings:\n\`\`\`javascript\n${codeToReview}\n\`\`\``,
    },
  ];

  // Agentic loop — main agent runs until it's done calling specialists
  while (true) {
    const response = await client.messages.create({
      model: "claude-opus-4-6", // orchestrator uses the most capable model
      max_tokens: 2048,
      tools,
      messages,
    });

    messages.push({ role: "assistant", content: response.content });

    if (response.stop_reason === "end_turn") {
      // Final answer synthesized from all specialists
      for (const block of response.content) {
        if (block.type === "text") {
          console.log("\n📋 Main Agent's Final Report (synthesized from all specialists):");
          console.log(block.text);
        }
      }
      break;
    }

    if (response.stop_reason === "tool_use") {
      const toolResults: Anthropic.ToolResultBlockParam[] = [];

      for (const block of response.content) {
        if (block.type === "tool_use") {
          const input = block.input as { code: string };
          let result = "";

          // HERE: each tool call triggers a subagent (new Claude API call)
          if (block.name === "ask_security_expert") {
            result = await securityExpert(input.code);
          } else if (block.name === "ask_performance_expert") {
            result = await performanceExpert(input.code);
          } else if (block.name === "ask_style_expert") {
            result = await styleExpert(input.code);
          }

          toolResults.push({ type: "tool_result", tool_use_id: block.id, content: result });
        }
      }

      messages.push({ role: "user", content: toolResults });
    }
  }
}

main().catch(console.error);
