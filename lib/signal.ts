"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getDatabase,
  onChildAdded,
  onDisconnect,
  onValue,
  push,
  ref,
  remove,
  set,
  update,
  type Database,
} from "firebase/database";
import { publicEnv } from "./env";

let db: Database | null = null;

export function getDb(): Database {
  if (db) return db;
  const app = getApps().length ? getApp() : initializeApp(publicEnv.firebase);
  db = getDatabase(app);
  return db;
}

export type TrackRef = { sessionId: string; trackName: string; kind: "audio" | "video" };

export type PeerNode = {
  name: string;
  at: number;
  camOn: boolean;
  micOn: boolean;
  screenOn: boolean;
  tracks?: Record<string, TrackRef>;
};

export function peerPath(code: string, peerId: string) {
  return `rooms/${code}/peers/${peerId}`;
}

export async function announcePeer(code: string, peerId: string, node: PeerNode) {
  const database = getDb();
  const r = ref(database, peerPath(code, peerId));
  await set(r, node);
  onDisconnect(r).remove();
}

export async function patchPeer(code: string, peerId: string, patch: Partial<PeerNode>) {
  await update(ref(getDb(), peerPath(code, peerId)), patch);
}

export async function dropPeer(code: string, peerId: string) {
  await remove(ref(getDb(), peerPath(code, peerId)));
}

export function watchPeers(code: string, cb: (peers: Record<string, PeerNode>) => void) {
  return onValue(ref(getDb(), `rooms/${code}/peers`), (snap) => {
    cb((snap.val() as Record<string, PeerNode>) ?? {});
  });
}

export function pushDocUpdate(code: string, peerId: string, updateB64: string) {
  return push(ref(getDb(), `rooms/${code}/doc/u`), { f: peerId, u: updateB64, at: Date.now() });
}

export function watchDocUpdates(
  code: string,
  onUpdate: (updateB64: string, key: string, at: number) => void,
) {
  return onChildAdded(ref(getDb(), `rooms/${code}/doc/u`), (snap) => {
    const v = snap.val();
    if (v?.u) onUpdate(v.u as string, snap.key as string, v.at as number);
  });
}

export function readSnapshot(code: string, cb: (updateB64: string | null) => void) {
  return onValue(
    ref(getDb(), `rooms/${code}/doc/snapshot`),
    (snap) => cb((snap.val()?.u as string) ?? null),
    { onlyOnce: true },
  );
}

export async function writeSnapshot(code: string, peerId: string, updateB64: string) {
  await set(ref(getDb(), `rooms/${code}/doc/snapshot`), { by: peerId, u: updateB64, at: Date.now() });
}

export async function pruneUpdates(code: string, keys: string[]) {
  await Promise.all(keys.map((k) => remove(ref(getDb(), `rooms/${code}/doc/u/${k}`))));
}

export async function saveMinutes(code: string, minutes: unknown) {
  await set(ref(getDb(), `rooms/${code}/minutes`), { minutes, at: Date.now() });
}

export function watchMinutes(code: string, cb: (minutes: unknown | null) => void) {
  return onValue(ref(getDb(), `rooms/${code}/minutes`), (snap) => cb(snap.val()?.minutes ?? null));
}
