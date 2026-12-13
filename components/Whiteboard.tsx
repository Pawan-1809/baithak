"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import "@excalidraw/excalidraw/index.css";
import { onValue, ref, remove, set } from "firebase/database";
import { getDb } from "@/lib/signal";
import type { RoomDoc } from "@/lib/doc";
import s from "./whiteboard.module.css";
import { Close } from "./icons";

const Excalidraw = dynamic(
  async () => (await import("@excalidraw/excalidraw")).Excalidraw,
  { ssr: false },
);

type Element = Record<string, unknown> & { id: string; version: number; versionNonce: number };

const PALETTE = ["#e0913f", "#7f9c6b", "#8f7cc4", "#c9736a", "#6f97b8"];

export default function Whiteboard({
  room,
  peerId,
  name,
  code,
  onClose,
}: {
  room: RoomDoc;
  peerId: string;
  name: string;
  code: string;
  onClose: () => void;
}) {
  const apiRef = useRef<{ updateScene: (s: { elements: Element[] }) => void } | null>(null);
  const knownRef = useRef<Set<string>>(new Set());
  const applyingRef = useRef(false);
  const localWriteRef = useRef(false);
  const [ready, setReady] = useState(false);
  const [collaborators, setCollaborators] = useState<Map<string, unknown>>(new Map());
  const color = PALETTE[peerId.charCodeAt(0) % PALETTE.length];
  const cursorSent = useRef(0);

  useEffect(() => {
    const board = room.board;
    const sync = () => {
      const elements = [...board.values()] as Element[];
      knownRef.current = new Set(elements.map((e) => e.id));
      applyingRef.current = true;
      apiRef.current?.updateScene({ elements });
      requestAnimationFrame(() => {
        applyingRef.current = false;
      });
    };
    const observer = () => {
      // our own edits are already on screen; re-applying them would wipe a shape mid-drag
      if (localWriteRef.current) {
        localWriteRef.current = false;
        return;
      }
      sync();
    };
    board.observe(observer);
    if (ready) sync();
    return () => board.unobserve(observer);
  }, [room.board, ready]);

  const onChange = useCallback(
    (elements: readonly Element[]) => {
      if (applyingRef.current) return;
      const board = room.board;
      localWriteRef.current = true;
      const present = new Set<string>();
      for (const el of elements) {
        present.add(el.id);
        const current = board.get(el.id) as Element | undefined;
        if (!current || current.version !== el.version || current.versionNonce !== el.versionNonce) {
          board.set(el.id, el as unknown as Record<string, unknown>);
        }
      }
      for (const id of Array.from(board.keys())) {
        if (!present.has(id) && knownRef.current.has(id)) board.delete(id);
      }
      knownRef.current = present;
    },
    [room.board],
  );

  useEffect(() => {
    const cursors = ref(getDb(), `rooms/${code}/cursors`);
    const stop = onValue(cursors, (snap) => {
      const raw = (snap.val() ?? {}) as Record<string, { x: number; y: number; name: string; color: string }>;
      const next = new Map<string, unknown>();
      for (const [id, c] of Object.entries(raw)) {
        if (id === peerId || !c) continue;
        next.set(id, {
          pointer: { x: c.x, y: c.y },
          button: "up",
          username: c.name,
          color: { background: c.color, stroke: c.color },
        });
      }
      setCollaborators(next);
    });
    const myCursor = ref(getDb(), `rooms/${code}/cursors/${peerId}`);
    return () => {
      stop();
      void remove(myCursor);
    };
  }, [code, peerId]);

  const onPointerUpdate = useCallback(
    (payload: { pointer: { x: number; y: number } }) => {
      const now = Date.now();
      if (now - cursorSent.current < 120) return;
      cursorSent.current = now;
      void set(ref(getDb(), `rooms/${code}/cursors/${peerId}`), {
        x: Math.round(payload.pointer.x),
        y: Math.round(payload.pointer.y),
        name,
        color,
        at: now,
      });
    },
    [code, peerId, name, color],
  );

  return (
    <div className={s.wrap}>
      <div className={s.head}>
        <span className={s.title}>Board</span>
        <span className={s.note}>everyone in the room can draw</span>
        <button className={s.close} onClick={onClose} aria-label="Close board">
          <Close size={16} />
        </button>
      </div>
      <div className={s.canvas}>
        <Excalidraw
          excalidrawAPI={(api) => {
            apiRef.current = api as unknown as { updateScene: (s: { elements: Element[] }) => void };
            // the splash is on by default in an empty scene; a shared board is never a fresh file
            api.updateScene({ appState: { showWelcomeScreen: false, openSidebar: null, theme: "dark" } as never });
            setReady(true);
          }}
          initialData={{
            elements: [...room.board.values()] as never[],
            appState: { viewBackgroundColor: "#141312", showWelcomeScreen: false, openSidebar: null, theme: "dark" },
            scrollToContent: true,
          }}
          onChange={(elements) => onChange(elements as unknown as Element[])}
          onPointerUpdate={onPointerUpdate}
          theme="dark"
          UIOptions={{ welcomeScreen: false, canvasActions: { loadScene: false, saveToActiveFile: false } }}
        />
      </div>
    </div>
  );
}
