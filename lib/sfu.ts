"use client";

import { publicEnv } from "./env";

export type PublishSpec = { track: MediaStreamTrack; trackName: string };
export type SubscribeSpec = { sessionId: string; trackName: string };

async function api<T>(path: string, method: "POST" | "PUT" | "GET", body?: unknown): Promise<T> {
  const res = await fetch(`/api/sfu/${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = { raw: text };
  }
  if (!res.ok) {
    const err = parsed as { errorCode?: string; errorDescription?: string; error?: string };
    const message =
      err?.errorDescription || err?.errorCode || err?.error || `request failed (${res.status})`;
    throw new Error(message);
  }
  return parsed as T;
}

export function newPeerConnection(): RTCPeerConnection {
  return new RTCPeerConnection({
    iceServers: [{ urls: publicEnv.stun }],
    bundlePolicy: "max-bundle",
  });
}

/** Resolve once ICE has gathered, or after `ms`, whichever comes first. */
export function gathered(pc: RTCPeerConnection, ms = 4000): Promise<void> {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      pc.removeEventListener("icegatheringstatechange", check);
      clearTimeout(timer);
      resolve();
    };
    const check = () => {
      if (pc.iceGatheringState === "complete") done();
    };
    const timer = setTimeout(done, ms);
    pc.addEventListener("icegatheringstatechange", check);
  });
}

export async function createSession(): Promise<string> {
  const res = await api<{ sessionId: string }>("sessions/new", "POST");
  return res.sessionId;
}

export async function publishOn(
  sessionId: string,
  pc: RTCPeerConnection,
  specs: PublishSpec[],
): Promise<void> {
  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  await gathered(pc);

  const body = {
    sessionDescription: { type: "offer", sdp: pc.localDescription?.sdp ?? "" },
    tracks: specs.map((s) => ({
      location: "local",
      mid: String(pc.getTransceivers().find((t) => t.sender.track === s.track)?.mid ?? ""),
      trackName: s.trackName,
    })),
  };

  const res = await api<{ sessionDescription?: RTCSessionDescriptionInit }>(
    `sessions/${sessionId}/tracks/new`,
    "POST",
    body,
  );
  if (res.sessionDescription) await pc.setRemoteDescription(res.sessionDescription);
}

export type SubscribeResult = { mid: string; trackName: string };

export async function subscribeOn(
  sessionId: string,
  pc: RTCPeerConnection,
  specs: SubscribeSpec[],
  onTracks?: (added: SubscribeResult[]) => void,
): Promise<SubscribeResult[]> {
  const res = await api<{
    sessionDescription?: RTCSessionDescriptionInit;
    tracks?: { mid?: string; trackName?: string; errorCode?: string }[];
  }>(`sessions/${sessionId}/tracks/new`, "POST", {
    tracks: specs.map((s) => ({ location: "remote", sessionId: s.sessionId, trackName: s.trackName })),
  });

  const added: SubscribeResult[] = [];
  for (const t of res.tracks ?? []) {
    if (t.mid && t.trackName) added.push({ mid: t.mid, trackName: t.trackName });
  }

  // The track event fires while the remote description is applied, so the
  // caller has to know which mid belongs to which publication first.
  onTracks?.(added);

  if (res.sessionDescription) {
    await pc.setRemoteDescription(res.sessionDescription);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await gathered(pc);
    await api(`sessions/${sessionId}/renegotiate`, "PUT", {
      sessionDescription: { type: "answer", sdp: pc.localDescription?.sdp ?? "" },
    });
  }

  return added;
}

export async function closeSessionTracks(sessionId: string, mids: string[]) {
  if (!mids.length) return;
  await api(`sessions/${sessionId}/tracks/close`, "PUT", {
    tracks: mids.map((mid) => ({ mid })),
  });
}
