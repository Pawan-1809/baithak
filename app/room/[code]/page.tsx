"use client";

import { useRouter } from "next/navigation";
import { use, useEffect, useMemo, useRef, useState } from "react";
import s from "../room.module.css";
import {
  Board, Cam, CamOff, Chat, Copy, Leave, Mic, MicOff, Screen, Send, Sparkle, Dot, Blur, Expand, Pip, Pin, Sun, Moon,
} from "@/components/icons";
import { useCall, type Participant } from "@/lib/use-call";

function initials(name: string) {
  return name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

function clockOf(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
}

function Video({ stream, muted, mirror }: { stream?: MediaStream | null; muted?: boolean; mirror?: boolean }) {
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    if (ref.current && stream) ref.current.srcObject = stream;
  }, [stream]);
  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted={muted}
      className={`${s.tileVideo} ${mirror ? s.tileMirror : ""}`}
    />
  );
}

function Tile({ p, stream, screen }: { p: Participant; stream?: MediaStream; screen?: MediaStream }) {
  const showing = p.screenOn && screen ? screen : stream;
  return (
    <div className={`${s.tile} ${p.isSelf ? s.tileSelf : ""}`}>
      <div className={s.tileUnder}>
        <span className={s.initials}>{initials(p.name)}</span>
      </div>
      {showing && <Video stream={showing} muted={p.isSelf} mirror={p.isSelf} />}
      <span className={`${s.chip} ${p.micOn ? "" : s.chipMuted}`}>
        {p.micOn ? <Mic size={12} /> : <MicOff size={12} />}
        {p.name}
        {p.isSelf ? " (you)" : ""}
        {p.screenOn ? " · presenting" : ""}
      </span>
      {!showing && !p.camOn && (
        <span className={s.tileOffNote}>
          <CamOff size={12} /> camera off
        </span>
      )}
    </div>
  );
}

export default function RoomPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const router = useRouter();
  const [name, setName] = useState("");
  const [nameDraft, setNameDraft] = useState("");

  useEffect(() => {
    const fromQuery = new URLSearchParams(window.location.search).get("name");
    const stored = localStorage.getItem("baithak:name");
    const resolved = (fromQuery || stored || "").trim();
    if (resolved) {
      localStorage.setItem("baithak:name", resolved);
      setName(resolved);
      return;
    }
    // no name is fine: walk in as Anonymous, like a stranger at a real baithak
    setName(`Anonymous ${Math.random().toString(36).slice(2, 6)}`);
  }, []);

  if (!name) {
    const walk = () => {
      const chosen = nameDraft.trim() || `Anonymous ${Math.random().toString(36).slice(2, 6)}`;
      localStorage.setItem("baithak:name", chosen);
      setName(chosen);
    };
    return (
      <div className={s.gate}>
        <div className={`${s.gateCard} glass`}>
          <span className={s.gateBrand}>Baithak</span>
          <h1 className={s.gateTitle}>Join {code}</h1>
          <p className={s.gateNote}>
            Your camera and mic start on. You can turn both off inside the room.
          </p>
          <input
            className={s.gateInput}
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && walk()}
            placeholder="Your name (or leave it blank)"
            autoFocus
          />
          <button className="btn btn-primary" onClick={walk}>
            Walk in
          </button>
        </div>
      </div>
    );
  }

  return <Room code={code} name={name} onLeave={() => router.push("/")} />;
}

function Room({ code, name, onLeave }: { code: string; name: string; onLeave: () => void }) {
  const call = useCall(code, name);
  const [tab, setTab] = useState<"chat" | "transcript" | "minutes">("chat");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [sheet, setSheet] = useState<null | "chat" | "minutes" | "live">(null);
  const [pinned, setPinned] = useState<string[]>([]);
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
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`baithak:pins:${code}`);
      if (raw) setPinned(JSON.parse(raw) as string[]);
    } catch {}
  }, [code]);

  const togglePin = (id: string) => {
    setPinned((prev) => {
      const next = prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id];
      try {
        localStorage.setItem(`baithak:pins:${code}`, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const clock = useMemo(() => {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const sec = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${sec}`;
  }, [seconds]);

  const people: Participant[] = call.participants.length
    ? call.participants
    : [{ id: call.peerId, name, camOn: call.camOn, micOn: call.micOn, screenOn: call.screenOn, isSelf: true }];
  const cols = people.length <= 1 ? 1 : people.length <= 4 ? 2 : people.length <= 9 ? 3 : 4;

  function enterFullscreen() {
    const el = document.documentElement;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.().catch(() => {});
  }

  async function enterPip() {
    const video = document.querySelector<HTMLVideoElement>("video:not([muted])") ?? document.querySelector("video");
    if (!video) return;
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await video.requestPictureInPicture();
    } catch {
      /* some browsers refuse pip without a user gesture on the video itself */
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setToast("Copy failed, the room code is " + code);
    }
  }

  return (
    <div className={s.shell}>
      <header className={s.top}>
        <span className={s.wordmark}>Baithak</span>
        <span className={s.slash}>/</span>
        <span className={s.roomName}>{code}</span>
        <button className={`${s.code} ${copied ? s.codeCopied : ""}`} onClick={copyLink}>
          <Copy size={13} />
          {copied ? "copied" : "invite"}
        </button>
        <div className={s.topRight}>
          <span className={s.level} aria-hidden>
            {[0.2, 0.45, 0.7, 0.95].map((step, i) => (
              <i
                key={i}
                className={s.levelBar}
                style={{ opacity: call.micLevel > step * 0.06 ? 1 : 0.18 }}
              />
            ))}
          </span>
          <span className={s.who}>
            <span className={s.live} />
            {people.length}
            <span className={s.whoLong}> in the room</span>
          </span>
          <span className={`${s.timer} mono`}>{clock}</span>
        </div>
      </header>

      <div className={s.body}>
        <div className={s.stage}>
          <div className={s.frame}>
            <div className={s.grid} style={{ ["--cols" as string]: cols }}>
              {people.map((p) => (
                <Tile
                  key={p.id}
                  p={p}
                  stream={p.isSelf ? call.localStream ?? undefined : call.streams[p.id]?.cam}
                  screen={p.isSelf ? undefined : call.streams[p.id]?.screen}
                />
              ))}
            </div>
          </div>
        </div>

        <aside className={`${s.rail} glass ${sheet === null ? s.railMobileHidden : ""}`}>
          <button className={s.sheetHandle} onClick={() => setSheet(null)} aria-label="Close panel" />
          <div className={s.railHead}>
            <button
              className={`${s.tab} ${tab === "chat" ? s.tabOn : ""}`}
              onClick={() => {
                setTab("chat");
                setSheet("chat");
              }}
            >
              <Chat size={14} /> Chat
            </button>
            <button
              className={`${s.tab} ${tab === "transcript" ? s.tabOn : ""}`}
              onClick={() => {
                setTab("transcript");
                setSheet("live");
              }}
            >
              <Dot /> Live
            </button>
            <button
              className={`${s.tab} ${tab === "minutes" ? s.tabOn : ""}`}
              onClick={() => {
                setTab("minutes");
                setSheet("minutes");
              }}
            >
              <Sparkle size={14} /> Minutes
            </button>
          </div>

          <div className={s.railBody}>
            {tab === "chat" &&
              (call.chat.length === 0 ? (
                <p className={s.empty}>
                  Nothing here yet. Messages land for everyone in the room, including people who join later.
                </p>
              ) : (
                call.chat
                  .slice()
                  .sort((x, y) => {
                    const px = pinned.includes(x.id) ? 0 : 1;
                    const py = pinned.includes(y.id) ? 0 : 1;
                    return px - py || x.at - y.at;
                  })
                  .map((m) => (
                  <div className={`${s.msg} ${pinned.includes(m.id) ? s.msgPinned : ""}`} key={m.id}>
                    <span className={s.avatar}>{initials(m.who)}</span>
                    <div className={s.msgBody}>
                      <span className={s.msgWho}>
                        <b>{m.who}</b>
                        <span className="mono">{clockOf(m.at)}</span>
                      </span>
                      <span className={s.msgText}>{m.text}</span>
                    </div>
                    <button
                      className={`${s.pinBtn} ${pinned.includes(m.id) ? s.pinOn : ""}`}
                      onClick={() => togglePin(m.id)}
                      aria-label={pinned.includes(m.id) ? "Unpin" : "Pin"}
                    >
                      <Pin size={13} />
                    </button>
                  </div>
                ))
              ))}

            {call.aiError && <p className={s.aiWarn}>{call.aiError}</p>}

            {tab === "transcript" &&
              (call.transcript.length === 0 ? (
                <p className={s.empty}>
                  The transcript starts on its own once someone speaks. It runs in short slices from each
                  microphone, so it keeps working when you are the only one talking.
                </p>
              ) : (
                call.transcript.map((l) => (
                  <div className={s.line} key={l.id}>
                    <span className={s.lineAt}>{clockOf(l.at)}</span>
                    <span>
                      <span className={s.lineWho}>{l.who}</span>
                      <div className={s.lineText}>{l.text}</div>
                    </span>
                  </div>
                ))
              ))}

            {tab === "minutes" &&
              (call.minutes ? (
                <div className={s.minutes}>
                  <h3 className={s.minutesTitle}>Summary</h3>
                  <p className={s.minutesText}>{call.minutes.summary || "Nothing worth summarising yet."}</p>
                  {(call.minutes.keyPoints ?? []).length > 0 && (
                    <>
                      <h3 className={s.minutesTitle}>Key points</h3>
                      <ul className={s.list}>
                        {(call.minutes.keyPoints ?? []).map((k, i) => (
                          <li key={i}>{k}</li>
                        ))}
                      </ul>
                    </>
                  )}
                  {(call.minutes.actionItems ?? []).length > 0 && (
                    <>
                      <h3 className={s.minutesTitle}>Action items</h3>
                      <ul className={s.list}>
                        {(call.minutes.actionItems ?? []).map((a, i) => (
                          <li key={i}>
                            <b>{a.owner}</b> {a.task}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  {(call.minutes.dates ?? []).length > 0 && (
                    <>
                      <h3 className={s.minutesTitle}>Dates</h3>
                      <ul className={s.list}>
                        {(call.minutes.dates ?? []).map((d, i) => (
                          <li key={i}>
                            <b>{d.when}</b> {d.what}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              ) : (
                <p className={s.empty}>
                  Minutes appear once there is something to summarise. Nothing to press: they refresh as the
                  call goes on and again when it ends.
                </p>
              ))}
          </div>

          {tab === "chat" && (
            <div className={s.composer}>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Message everyone"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && draft.trim()) {
                    call.sendChat(draft);
                    setDraft("");
                  }
                }}
              />
              <button
                className={s.send}
                aria-label="Send"
                onClick={() => {
                  if (!draft.trim()) return;
                  call.sendChat(draft);
                  setDraft("");
                }}
              >
                <Send size={16} />
              </button>
            </div>
          )}
        </aside>
      </div>

      <div className={s.controls}>
        <div className={s.bar}>
          <button
            className={`${s.ctl} ${call.micOn ? "" : s.ctlOff}`}
            onClick={call.toggleMic}
            aria-label={call.micOn ? "Mute" : "Unmute"}
          >
            {call.micOn ? <Mic /> : <MicOff />}
            <span className={s.tip}>{call.micOn ? "Mute" : "Unmute"}</span>
          </button>
          <button
            className={`${s.ctl} ${call.camOn ? "" : s.ctlOff}`}
            onClick={call.toggleCam}
            aria-label={call.camOn ? "Camera off" : "Camera on"}
          >
            {call.camOn ? <Cam /> : <CamOff />}
            <span className={s.tip}>{call.camOn ? "Camera off" : "Camera on"}</span>
          </button>
          <button
            className={`${s.ctl} ${s.ctlShare} ${call.screenOn ? s.ctlOn : ""}`}
            onClick={call.toggleScreen}
            aria-label="Share screen"
          >
            <Screen />
            <span className={s.tip}>{call.screenOn ? "Stop sharing" : "Share screen"}</span>
          </button>
          <span className={s.sep} />
          <button
            className={`${s.ctl} ${call.blurOn ? s.ctlOn : ""}`}
            onClick={call.toggleBlur}
            aria-label="Blur camera"
          >
            <Blur />
            <span className={s.tip}>{call.blurOn ? "Blur off" : "Blur camera"}</span>
          </button>
          <button
            className={s.ctl}
            onClick={() => window.open("https://excalidraw.com", "_blank", "noopener")}
            aria-label="Open Excalidraw"
          >
            <Board />
            <span className={s.tip}>Excalidraw</span>
          </button>
          <button className={`${s.ctl} ${s.ctlDesktop}`} onClick={enterFullscreen} aria-label="Fullscreen">
            <Expand />
            <span className={s.tip}>Fullscreen</span>
          </button>
          <button className={`${s.ctl} ${s.ctlDesktop}`} onClick={enterPip} aria-label="Picture in picture">
            <Pip />
            <span className={s.tip}>Picture in picture</span>
          </button>
          <button
            className={s.ctl}
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            aria-label="Switch theme"
          >
            {theme === "dark" ? <Sun /> : <Moon />}
            <span className={s.tip}>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
          </button>
          <button
            className={s.ctl}
            aria-label="Chat"
            onClick={() => {
              setTab("chat");
              setSheet(sheet === "chat" ? null : "chat");
            }}
          >
            <Chat />
            <span className={s.tip}>Chat</span>
          </button>
          <button
            className={s.ctl}
            aria-label="Minutes"
            onClick={() => {
              setTab("minutes");
              setSheet(sheet === "minutes" ? null : "minutes");
              void call.writeMinutesNow();
            }}
          >
            <Sparkle />
            <span className={s.tip}>Minutes</span>
          </button>
          <span className={s.sep} />
          <button className={`${s.ctl} ${s.leave}`} aria-label="Leave" onClick={onLeave}>
            <Leave />
            <span className={s.tip}>Leave</span>
          </button>
        </div>
      </div>

      {call.error && <div className={s.errorBar}>{call.error}</div>}
      <div className={s.toasts}>{toast && <div className={s.toast}>{toast}</div>}</div>
    </div>
  );
}
