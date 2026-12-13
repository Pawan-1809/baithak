"use client";

import * as Y from "yjs";
import {
  pushDocUpdate,
  readSnapshot,
  watchDocUpdates,
  writeSnapshot,
  pruneUpdates,
} from "./signal";

export type ChatMessage = { id: string; who: string; text: string; at: number };
export type TranscriptLine = { id: string; who: string; text: string; at: number };

export type RoomDoc = {
  doc: Y.Doc;
  board: Y.Map<Record<string, unknown>>;
  chat: Y.Array<ChatMessage>;
  transcript: Y.Array<TranscriptLine>;
  meta: Y.Map<unknown>;
};

export function createRoomDoc(): RoomDoc {
  const doc = new Y.Doc();
  return {
    doc,
    board: doc.getMap<Record<string, unknown>>("board"),
    chat: doc.getArray<ChatMessage>("chat"),
    transcript: doc.getArray<TranscriptLine>("transcript"),
    meta: doc.getMap<unknown>("meta"),
  };
}

function toB64(u: Uint8Array) {
  let s = "";
  for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s);
}

function fromB64(b: string) {
  const raw = atob(b);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/**
 * Wires a room document to the signalling channel.
 *
 * Every local change is pushed as one Yjs update. Remote updates are applied
 * idempotently, so two peers pushing at the same moment merge instead of
 * fighting. A late joiner starts from the last snapshot plus whatever updates
 * landed after it, which is why joining a long meeting is cheap.
 *
 * Whoever has the lowest peer id in the room is the scribe: it writes the
 * snapshot and prunes updates the snapshot already covers.
 */
export function attachDoc(code: string, peerId: string, room: RoomDoc) {
  const seen = new Map<string, number>();
  let snapshotAt = 0;
  let sinceSnapshot = 0;
  let isScribe = false;
  let ready = false;
  const pending: string[] = [];

  const maybeCompact = async () => {
    if (!isScribe || sinceSnapshot < 80) return;
    sinceSnapshot = 0;
    snapshotAt = Date.now();
    await writeSnapshot(code, peerId, toB64(Y.encodeStateAsUpdate(room.doc)));
    const stale = [...seen.entries()].filter(([, at]) => at <= snapshotAt).map(([k]) => k);
    for (const k of stale) seen.delete(k);
    if (stale.length) await pruneUpdates(code, stale);
  };

  room.doc.on("update", (update: Uint8Array, origin: unknown) => {
    if (origin === "remote") return;
    pushDocUpdate(code, peerId, toB64(update));
    sinceSnapshot++;
    void maybeCompact();
  });

  const stopUpdates = watchDocUpdates(code, (b64, key, at) => {
    if (seen.has(key)) return;
    seen.set(key, at);
    if (at <= snapshotAt) return;
    if (!ready) {
      pending.push(b64);
      return;
    }
    Y.applyUpdate(room.doc, fromB64(b64), "remote");
  });

  const stopSnapshot = readSnapshot(code, (b64) => {
    if (b64) Y.applyUpdate(room.doc, fromB64(b64), "remote");
    ready = true;
    for (const p of pending.splice(0)) Y.applyUpdate(room.doc, fromB64(p), "remote");
  });

  return {
    setScribe(v: boolean) {
      isScribe = v;
    },
    destroy() {
      stopUpdates();
      stopSnapshot();
      room.doc.destroy();
    },
  };
}
