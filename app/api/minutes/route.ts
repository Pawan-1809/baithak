import { NextRequest, NextResponse } from "next/server";
import { serverEnv } from "@/lib/env";

export const maxDuration = 60;

const MODEL = "gemini-3.5-flash";
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

export type Minutes = {
  summary: string;
  keyPoints: string[];
  actionItems: { owner: string; task: string }[];
  dates: { what: string; when: string }[];
  decisions: string[];
};

const SCHEMA = {
  type: "object",
  properties: {
    summary: { type: "string" },
    keyPoints: { type: "array", items: { type: "string" } },
    actionItems: {
      type: "array",
      items: {
        type: "object",
        properties: { owner: { type: "string" }, task: { type: "string" } },
        required: ["owner", "task"],
      },
    },
    dates: {
      type: "array",
      items: {
        type: "object",
        properties: { what: { type: "string" }, when: { type: "string" } },
        required: ["what", "when"],
      },
    },
    decisions: { type: "array", items: { type: "string" } },
  },
  required: ["summary", "keyPoints", "actionItems", "dates", "decisions"],
} as const;

export async function POST(req: NextRequest) {
  if (!serverEnv.geminiKey) {
    return NextResponse.json({ error: "ai_not_configured" }, { status: 503 });
  }
  const body = await req.json().catch(() => null);
  const lines: { speaker: string; text: string; at: number }[] = body?.transcript ?? [];
  if (!Array.isArray(lines) || lines.length === 0) {
    return NextResponse.json({ error: "empty_transcript" }, { status: 400 });
  }

  const transcript = lines
    .map((l) => `${l.speaker}: ${l.text}`)
    .join("\n")
    .slice(-24000);

  const prompt = `You are writing the minutes of a meeting from its transcript.

Rules:
- Use only what the transcript says. Do not invent decisions, owners or dates.
- If an action item has no clear owner, use "unassigned".
- If a date or deadline is mentioned loosely ("next Friday"), write it as it was said.
- Write the summary in 3 to 5 sentences, plain and specific.
- Keep key points to the 5 most important, one line each.
- Leave an array empty rather than guessing.

Transcript:
${transcript}`;

  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: "application/json",
      responseSchema: SCHEMA,
    },
  };

  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": serverEnv.geminiKey },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const detail = await res.text();
      return NextResponse.json(
        { error: "minutes_failed", status: res.status, detail: detail.slice(0, 400) },
        { status: 502 },
      );
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const parsed = JSON.parse(text) as Minutes;
    return NextResponse.json({ minutes: parsed, model: MODEL, at: Date.now() });
  } catch (err) {
    return NextResponse.json({ error: "minutes_failed", detail: String(err).slice(0, 200) }, { status: 502 });
  }
}
