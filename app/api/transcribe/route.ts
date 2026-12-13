import { NextRequest, NextResponse } from "next/server";
import { serverEnv } from "@/lib/env";

export const maxDuration = 60;

const MODELS = ["gemini-3.5-transcribe", "gemini-3.1-flash-lite"];
const endpointFor = (model: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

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
      const text: string =
        data?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text ?? "")
          .join(" ")
          .trim() ?? "";
      return NextResponse.json({ text, model });
    } catch (err) {
      last = { status: 0, detail: String(err).slice(0, 200) };
    }
  }
  return NextResponse.json(
    { error: "transcribe_failed", status: last.status, detail: last.detail },
    { status: 502 },
  );
}
