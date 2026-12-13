import { NextRequest, NextResponse } from "next/server";
import { serverEnv } from "@/lib/env";

/**
 * Thin proxy in front of the Cloudflare Realtime SFU Connection API.
 * The App Secret never leaves the server; the browser only ever sees
 * session ids, track names and SDP.
 *
 * Allowed shapes:
 *   POST  sessions/new
 *   POST  sessions/:id/tracks/new
 *   PUT   sessions/:id/renegotiate
 *   PUT   sessions/:id/tracks/close
 *   GET   sessions/:id
 */
const BASE = "https://rtc.live.cloudflare.com/v1";
const ALLOWED = [
  /^sessions\/new$/,
  /^sessions\/[\w-]+\/tracks\/new$/,
  /^sessions\/[\w-]+\/tracks\/update$/,
  /^sessions\/[\w-]+\/tracks\/close$/,
  /^sessions\/[\w-]+\/renegotiate$/,
  /^sessions\/[\w-]+$/,
];

async function forward(req: NextRequest, path: string[]) {
  if (!serverEnv.sfuAppId || !serverEnv.sfuAppSecret) {
    return NextResponse.json(
      { error: "sfu_not_configured", message: "The calling service is not set up yet." },
      { status: 503 },
    );
  }
  const rel = path.join("/");
  if (!ALLOWED.some((re) => re.test(rel))) {
    return NextResponse.json({ error: "not_allowed" }, { status: 403 });
  }
  const url = `${BASE}/apps/${serverEnv.sfuAppId}/${rel}`;
  const body = req.method === "GET" ? undefined : await req.text();

  const upstream = await fetch(url, {
    method: req.method,
    headers: {
      Authorization: `Bearer ${serverEnv.sfuAppSecret}`,
      "Content-Type": "application/json",
    },
    body,
    cache: "no-store",
  });

  const text = await upstream.text();
  return new NextResponse(text, {
    status: upstream.status,
    headers: { "Content-Type": "application/json" },
  });
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  return forward(req, path);
}

export async function PUT(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  return forward(req, path);
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  return forward(req, path);
}
