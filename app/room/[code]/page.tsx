"use client";

import { use, useEffect, useMemo, useState } from "react";
import s from "../room.module.css";
import {
  Board, Cam, CamOff, Chat, Copy, Leave, Mic, MicOff, Screen, Send, Sparkle, Dot,
} from "@/components/icons";

/* Preview state until the call transport lands. Nothing here is networked yet. */
type Participant = {
  id: string;
  name: string;
  micOn: boolean;
  camOn: boolean;
  speaking: boolean;
  isSelf?: boolean;
};

const preview: Participant[] = [
  { id: "p1", name: "Aarush", micOn: true, camOn: true, speaking: true, isSelf: true },
  { id: "p2", name: "Ankit Raj", micOn: true, camOn: true, speaking: false },
  { id: "p3", name: "Mahima", micOn: false, camOn: true, speaking: false },
  { id: "p4", name: "Sahil", micOn: true, camOn: false, speaking: false },
];

const previewChat = [
  { id: "c1", who: "Ankit Raj", at: "14:02", text: "board pe design wala part dekh lo, right side" },
  { id: "c2", who: "Mahima", at: "14:03", text: "haan dekh rahi hoon, ek min" },
  { id: "c3", who: "Aarush", at: "14:04", text: "main deadline wala box bana raha hoon" },
];

const previewTranscript = [
  { id: "t1", at: "14:01", who: "Aarush", text: "Chalo shuru karein. Aaj ka agenda teen cheez hai." },
  { id: "t2", at: "14:02", who: "Ankit Raj", text: "Pehla whiteboard ka sync, phir deployment, phir timeline." },
  { id: "t3", at: "14:03", who: "Mahima", text: "Deployment ke liye Vercel free tier kaafi hai." },
];

function initials(name: string) {
  return name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

function Tile({ p }: { p: Participant }) {
  return (
    <div className={`${s.tile} ${p.speaking ? s.speaking : ""}`}>
      <div className={s.tileUnder}>
        <span className={s.initials}>{initials(p.name)}</span>
      </div>
      <video autoPlay muted playsInline className={s.tileVideo} />
      {!p.camOn && (
        <span className={s.tileOffNote}>
          <CamOff size={12} /> camera off
        </span>
      )}
      <span className={`${s.chip} ${p.micOn ? "" : s.chipMuted}`}>
        {p.micOn ? <Mic size={12} /> : <MicOff size={12} />}
        {p.name}
        {p.isSelf ? " (you)" : ""}
      </span>
    </div>
  );
}

export default function RoomPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const [tab, setTab] = useState<"chat" | "transcript" | "minutes">("chat");
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  const [board, setBoard] = useState(false);
  const [copied, setCopied] = useState(false);
  const [draft, setDraft] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const t = setInterval(() => setSeconds((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const clock = useMemo(() => {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const sec = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${sec}`;
  }, [seconds]);

  const cols = preview.length <= 1 ? 1 : preview.length <= 4 ? 2 : 3;

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setToast("Copy failed, code is " + code);
    }
  }

  return (
    <div className={s.shell}>
      <header className={s.top}>
        <span className={s.wordmark}>Baithak</span>
        <span className={s.slash}>/</span>
        <span className={s.roomName}>{code}</span>
        <button
          className={`${s.code} ${copied ? s.codeCopied : ""}`}
          onClick={copyCode}
          aria-label="Copy room link"
        >
          <Copy size={13} />
          {copied ? "copied" : "invite"}
        </button>
        <div className={s.topRight}>
          <span className={s.who}>
            <span className={s.live} />
            {preview.length} in the room
          </span>
          <span className={`${s.timer} mono`}>{clock}</span>
        </div>
      </header>

      <div className={s.body}>
        <div className={s.stage}>
          <div className={s.frame}>
            <div className={s.grid} style={{ ["--cols" as string]: cols }}>
              {preview.map((p) => (
                <Tile key={p.id} p={p} />
              ))}
            </div>
          </div>
        </div>

        <aside className={`${s.rail} frost`}>
          <div className={s.railHead}>
            <button className={`${s.tab} ${tab === "chat" ? s.tabOn : ""}`} onClick={() => setTab("chat")}>
              <Chat size={14} /> Chat
            </button>
            <button
              className={`${s.tab} ${tab === "transcript" ? s.tabOn : ""}`}
              onClick={() => setTab("transcript")}
            >
              <Dot /> Live
            </button>
            <button
              className={`${s.tab} ${tab === "minutes" ? s.tabOn : ""}`}
              onClick={() => setTab("minutes")}
            >
              <Sparkle size={14} /> Minutes
            </button>
          </div>

          <div className={s.railBody}>
            {tab === "chat" &&
              previewChat.map((m) => (
                <div className={s.msg} key={m.id}>
                  <span className={s.avatar}>{initials(m.who)}</span>
                  <div className={s.msgBody}>
                    <span className={s.msgWho}>
                      <b>{m.who}</b>
                      <span className="mono">{m.at}</span>
                    </span>
                    <span className={s.msgText}>{m.text}</span>
                  </div>
                </div>
              ))}

            {tab === "transcript" &&
              previewTranscript.map((l) => (
                <div className={s.line} key={l.id}>
                  <span className={s.lineAt}>{l.at}</span>
                  <span>
                    <span className={s.lineWho}>{l.who}</span>
                    <div className={s.lineText}>{l.text}</div>
                  </span>
                </div>
              ))}

            {tab === "minutes" && (
              <p className={s.empty}>
                Minutes build themselves as people talk. Nothing to show yet, the call has only
                just started.
              </p>
            )}
          </div>

          {tab === "chat" && (
            <div className={s.composer}>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Message everyone"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && draft.trim()) {
                    setDraft("");
                    setToast("Chat connects with the room transport");
                  }
                }}
              />
              <button className={s.send} aria-label="Send">
                <Send size={16} />
              </button>
            </div>
          )}
        </aside>
      </div>

      <div className={s.controls}>
        <div className={s.bar}>
          <button
            className={`${s.ctl} ${mic ? "" : s.ctlOff}`}
            onClick={() => setMic((v) => !v)}
            aria-label={mic ? "Mute" : "Unmute"}
          >
            {mic ? <Mic /> : <MicOff />}
            <span className={s.tip}>{mic ? "Mute" : "Unmute"}</span>
          </button>
          <button
            className={`${s.ctl} ${cam ? "" : s.ctlOff}`}
            onClick={() => setCam((v) => !v)}
            aria-label={cam ? "Camera off" : "Camera on"}
          >
            {cam ? <Cam /> : <CamOff />}
            <span className={s.tip}>{cam ? "Camera off" : "Camera on"}</span>
          </button>
          <button className={s.ctl} aria-label="Share screen">
            <Screen />
            <span className={s.tip}>Share screen</span>
          </button>
          <span className={s.sep} />
          <button
            className={`${s.ctl} ${board ? s.ctlOn : ""}`}
            onClick={() => setBoard((v) => !v)}
            aria-label="Whiteboard"
          >
            <Board />
            <span className={s.tip}>Whiteboard</span>
          </button>
          <button className={s.ctl} aria-label="Chat" onClick={() => setTab("chat")}>
            <Chat />
            <span className={s.tip}>Chat</span>
          </button>
          <button className={s.ctl} aria-label="Minutes" onClick={() => setTab("minutes")}>
            <Sparkle />
            <span className={s.tip}>Minutes</span>
          </button>
          <span className={s.sep} />
          <button className={`${s.ctl} ${s.leave}`} aria-label="Leave">
            <Leave />
            <span className={s.tip}>Leave</span>
          </button>
        </div>
      </div>

      <div className={s.toasts}>
        {toast && <div className={s.toast}>{toast}</div>}
      </div>
    </div>
  );
}
