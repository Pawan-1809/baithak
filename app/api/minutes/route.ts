import { NextRequest, NextResponse } from "next/server";
import { serverEnv } from "@/lib/env";

export const maxDuration = 60;

// Free tier models get busy. Try in order rather than failing the meeting.
const MODELS = ["gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-flash-lite-latest"];
const endpointFor = (model: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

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

  let last = { status: 0, detail: "" };
  for (const model of MODELS) {
    try {
      const res = await fetch(endpointFor(model), {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": serverEnv.geminiKey },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        last = { status: res.status, detail: (await res.text()).slice(0, 300) };
        continue;
      }
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      const parsed = JSON.parse(text) as Minutes;
      return NextResponse.json({ minutes: parsed, model, at: Date.now() });
    } catch (err) {
      last = { status: 0, detail: String(err).slice(0, 200) };
    }
  }
  return NextResponse.json(
    { error: "minutes_failed", status: last.status, detail: last.detail },
    { status: 502 },
  );
}
