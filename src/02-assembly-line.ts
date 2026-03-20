import "dotenv/config";

/**
 * PATTERN 2: Sequential Pipeline — "The Assembly Line"
 *
 * ANALOGY: A car factory assembly line.
 * Each station does ONE specific job, then passes the work to the next station.
 * The car gets more complete at each step.
 *
 *   RAW IDEA
 *      │
 *      ▼
 *   [Station 1: Researcher Agent] ──▶ research notes
 *      │
 *      ▼
 *   [Station 2: Writer Agent] ──▶ draft article
 *      │
 *      ▼
 *   [Station 3: Editor Agent] ──▶ polished article
 *      │
 *      ▼
 *   [Station 4: Formatter Agent] ──▶ final HTML
 *
 * HOW IT WORKS:
 *   - Each agent is an independent Claude call
 *   - The OUTPUT of one agent becomes the INPUT of the next
 *   - Each agent has a specialized system prompt for its role
 *   - They don't know about each other — only about their own job
 *
 * KEY INSIGHT: You (the developer) control the pipeline in code.
 * This is NOT the AI deciding to chain agents — YOU are the orchestrator,
 * programmatically passing data from one Claude call to the next.
 *
 * WHEN TO USE:
 *   - Tasks with clear, linear stages (research → write → edit → publish)
 *   - When each stage needs very different expertise/instructions
 *   - When you want reliability (each stage is isolated and testable)
 *   - When earlier stages must complete before later ones can start
 */

import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

// ─────────────────────────────────────────────
// PIPELINE STATIONS (each is a focused subagent)
// ─────────────────────────────────────────────

// Station 1: Research raw facts about the topic
async function researchAgent(topic: string): Promise<string> {
  console.log("\n🔬 [Station 1: Researcher] Gathering facts...");
  const response = await client.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 512,
    system: `You are a researcher. Given a topic, provide 5 concise, factual bullet points.
Output ONLY the bullet points. No intro, no conclusion.`,
    messages: [{ role: "user", content: `Research topic: ${topic}` }],
  });
  const result = response.content[0].type === "text" ? response.content[0].text : "";
  console.log("   ✓ Research complete:", result.substring(0, 80) + "...");
  return result;
}

// Station 2: Write an article from the research notes
async function writerAgent(topic: string, researchNotes: string): Promise<string> {
  console.log("\n✍️  [Station 2: Writer] Drafting article...");
  const response = await client.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 768,
    system: `You are a blog writer. Using provided research notes, write an engaging 3-paragraph article.
Be conversational and clear. Include all the key facts from the notes.`,
    messages: [{
      role: "user",
      content: `Write an article about "${topic}" using these research notes:\n\n${researchNotes}`,
    }],
  });
  const result = response.content[0].type === "text" ? response.content[0].text : "";
  console.log("   ✓ Draft complete:", result.substring(0, 80) + "...");
  return result;
}

// Station 3: Edit and improve the draft
async function editorAgent(draft: string): Promise<string> {
  console.log("\n📝 [Station 3: Editor] Polishing the draft...");
  const response = await client.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 768,
    system: `You are a professional editor. Improve the given draft for:
1. Clarity and flow
2. Grammar and punctuation
3. Engaging opening and strong conclusion
Return ONLY the improved article text, nothing else.`,
    messages: [{ role: "user", content: `Edit this article:\n\n${draft}` }],
  });
  const result = response.content[0].type === "text" ? response.content[0].text : "";
  console.log("   ✓ Editing complete:", result.substring(0, 80) + "...");
  return result;
}

// Station 4: Format as HTML
async function formatterAgent(article: string): Promise<string> {
  console.log("\n🎨 [Station 4: Formatter] Converting to HTML...");
  const response = await client.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 1024,
    system: `You are an HTML formatter. Convert the given article to clean, semantic HTML.
Use: <article>, <h1>, <p> tags. Add a <meta name="description"> tag.
Return ONLY valid HTML. No markdown, no explanation.`,
    messages: [{ role: "user", content: `Format as HTML:\n\n${article}` }],
  });
  const result = response.content[0].type === "text" ? response.content[0].text : "";
  console.log("   ✓ Formatting complete");
  return result;
}

// ─────────────────────────────────────────────
// THE PIPELINE: Chain agents sequentially
// ─────────────────────────────────────────────

async function runAssemblyLine(topic: string): Promise<string> {
  // Each agent's output feeds directly into the next agent's input
  const research = await researchAgent(topic);
  const draft = await writerAgent(topic, research);   // uses research output
  const polished = await editorAgent(draft);           // uses draft output
  const html = await formatterAgent(polished);         // uses polished output
  return html;
}

async function main() {
  console.log("🏭 PATTERN 2: Assembly Line (Sequential Pipeline)");
  console.log("─".repeat(60));
  console.log('Topic: "Why TypeScript is popular"\n');

  const finalOutput = await runAssemblyLine("Why TypeScript is popular");

  console.log("\n📄 FINAL OUTPUT (HTML Article):");
  console.log("─".repeat(40));
  console.log(finalOutput);
  console.log("\n✅ Assembly line complete! Raw idea → HTML article in 4 stations.");
}

main().catch(console.error);
