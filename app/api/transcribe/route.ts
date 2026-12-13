import { NextRequest, NextResponse } from "next/server";
import { serverEnv } from "@/lib/env";

export const maxDuration = 60;

const MODEL = "gemini-3.5-transcribe";
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

export async function POST(req: NextRequest) {
  if (!serverEnv.geminiKey) {
    return NextResponse.json({ error: "ai_not_configured" }, { status: 503 });
  }

  const form = await req.formData();
  const audio = form.get("audio");
  if (!(audio instanceof Blob) || audio.size < 1200) {
    return NextResponse.json({ text: "" });
  }
  const mime = audio.type || "audio/webm";
  const bytes = Buffer.from(await audio.arrayBuffer());
  const b64 = bytes.toString("base64");

  const payload = {
    contents: [
      {
        parts: [
          {
            text:
              "Transcribe this meeting audio. Return only the words that were said, in the language they were said in, with normal punctuation. If there is no speech, return an empty string. Do not add commentary, speaker labels or timestamps.",
          },
          { inline_data: { mime_type: mime, data: b64 } },
        ],
      },
    ],
    generationConfig: { temperature: 0, maxOutputTokens: 2048 },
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
        { error: "transcribe_failed", status: res.status, detail: detail.slice(0, 400) },
        { status: 502 },
      );
    }
    const data = await res.json();
    const text: string = data?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text ?? "")
      .join(" ")
      .trim() ?? "";
    return NextResponse.json({ text });
  } catch (err) {
    return NextResponse.json({ error: "transcribe_failed", detail: String(err).slice(0, 200) }, { status: 502 });
  }
}
