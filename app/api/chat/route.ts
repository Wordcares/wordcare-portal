import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { CONTACT, OFFICE_HOURS } from "@/lib/contact";
import { buildSystemPrompt, chatRequestSchema, recentMessages } from "@/lib/chat";
import { publicOptions } from "@/lib/public-options";
import { clientIpHash } from "@/lib/rate-limit";
import { recordUsage, usageCount } from "@/lib/usage-limit";

export const maxDuration = 60;

const MODEL = "claude-opus-5-6";
const MAX_PER_VISITOR = 30; // in 15 minutes
const DEFAULT_DAILY_LIMIT = 300; // all visitors together, so a busy or abusive day cannot run up the bill

const UNAVAILABLE = "The assistant is not available right now. Please message a counsellor on WhatsApp.";
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

function dailyLimit() {
  const n = Number(process.env.CHAT_DAILY_LIMIT);
  return Number.isInteger(n) && n > 0 ? n : DEFAULT_DAILY_LIMIT;
}

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return fail(UNAVAILABLE, 503);
  const parsed = chatRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Please write a shorter question and try again.", 400);

  try {
    const key = `chat:${await clientIpHash()}`;
    const [mine, today] = await Promise.all([usageCount(key, 15), usageCount("chat:%", 24 * 60)]);
    if (mine >= MAX_PER_VISITOR) return fail("You have asked many questions in a short time. Please wait a few minutes, or message a counsellor on WhatsApp.", 429);
    if (today >= dailyLimit()) return fail(UNAVAILABLE, 429);
    await recordUsage(key);

    const system = buildSystemPrompt(await publicOptions(), CONTACT, OFFICE_HOURS);
    const page = parsed.data.category;
    const response = await new Anthropic({ maxRetries: 1, timeout: 25_000 }).beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [
        { type: "text", text: system, cache_control: { type: "ephemeral" } },
        ...(page ? [{ type: "text" as const, text: `The person is on the ${page} page, so assume their question is about ${page} unless they say otherwise.` }] : []),
      ],
      messages: recentMessages(parsed.data.messages),
    });

    const reply = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("").trim();
    if (response.stop_reason === "refusal" || !reply) {
      return NextResponse.json({ reply: "I cannot help with that question. A counsellor can assist you on WhatsApp." });
    }
    return NextResponse.json({ reply });
  } catch (e) {
    // Log the kind of failure only, never what the visitor wrote.
    if (e instanceof Anthropic.AuthenticationError) console.error("[chat] ANTHROPIC_API_KEY was rejected");
    else if (e instanceof Anthropic.RateLimitError) console.error("[chat] Anthropic rate limit reached");
    else if (e instanceof Anthropic.APIError) console.error("[chat] Anthropic API error", e.status);
    else console.error("[chat] Failed", e instanceof Error ? e.message : "unknown");
    return fail(UNAVAILABLE, 503);
  }
}
