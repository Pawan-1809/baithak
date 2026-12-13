"use client";

import { useRouter } from "next/navigation";
import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import s from "../room.module.css";
import {
  Board, Cam, CamOff, Chat, Copy, Leave, Mic, MicOff, Screen, Send, Sparkle, Dot, Blur, Expand, Pip, Pin, Sun, Moon, Dots, Chevron, Close,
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

  // A tile can be re-mounted when the layout reflows (docking, undocking,
  // joining, leaving), and a stream can gain its track after the element
  // exists. Both used to leave a black rectangle, so the element reattaches
  // and asks to play every time either side changes.
  const attach = useCallback(() => {
    const el = ref.current;
    if (!el || !stream) return;
    if (el.srcObject !== stream) el.srcObject = stream;
    const play = () => {
      void el.play().catch(() => {});
    };
    play();
    if (el.readyState < 2) {
      window.setTimeout(play, 200);
      window.setTimeout(play, 700);
    }
  }, [stream]);

  useEffect(() => {
    attach();
  }, [attach]);

  useEffect(() => {
    if (!stream) return;
    const onAdd = () => attach();
    stream.addEventListener("addtrack", onAdd);
    return () => stream.removeEventListener("addtrack", onAdd);
  }, [stream, attach]);

  return (
    <video
      ref={(el) => {
        ref.current = el;
        if (el) attach();
      }}
      autoPlay
      playsInline
      muted={muted}
      className={`${s.tileVideo} ${mirror ? s.tileMirror : ""}`}
    />
  );
}

function Tile({
  p,
  stream,
  screen,
  compact,
}: {
  p: Participant;
  stream?: MediaStream;
  screen?: MediaStream;
  compact?: boolean;
}) {
  const showing = p.screenOn && screen ? screen : stream;
  return (
    <div className={`${s.tile} ${p.isSelf ? s.tileSelf : ""}`}>
      <div className={s.tileUnder}>
        <span className={s.initials}>{initials(p.name)}</span>
      </div>
      {showing && <Video stream={showing} muted={p.isSelf} mirror={p.isSelf} />}
      <span className={`${s.chip} ${p.micOn ? "" : s.chipMuted}`}>
        {p.micOn ? <Mic size={12} /> : <MicOff size={12} />}
        {compact ? p.name.split(" ")[0] : p.name}
        {!compact && p.isSelf ? " (you)" : ""}
        {!compact && p.screenOn ? " · presenting" : ""}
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
  const [toolsOpen, setToolsOpen] = useState(false);
  const [allTiles, setAllTiles] = useState(false);
  const [selfRestored, setSelfRestored] = useState(false);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 900px)");
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const spotRef = useRef({ id: "", at: 0 });
  const [sheetUp, setSheetUp] = useState(false);
  const [dragY, setDragY] = useState(0);
  const dragRef = useRef({ startY: 0, active: false, dy: 0 });
  const stripRef = useRef<HTMLDivElement | null>(null);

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
  // Who gets the big tile: a screen share always wins, then whoever is loudest.
  // The speaker is held for a moment so the spotlight does not flicker between
  // two people breathing at the same level.
  // Your own face is never the big one while someone else is in the room:
  // the spotlight follows the loudest other person, then whoever spoke last,
  // then just the first other person. Only a screen share outranks that, and
  // your own share counts, because then the thing to look at is the screen.
  const remotes = people.filter((p) => !p.isSelf);
  let loudest: Participant | null = null;
  let top = 0.015;
  for (const p of remotes) {
    const l = call.levels[p.id] ?? 0;
    if (l > top) {
      top = l;
      loudest = p;
    }
  }
  const now = Date.now();
  const current = remotes.find((p) => p.id === spotRef.current.id);
  const currentLevel = current ? call.levels[current.id] ?? 0 : 0;
  // switch only when someone is clearly louder than whoever holds the
  // spotlight, otherwise two similar voices make the whole grid jump
  const clearlyLouder = !!loudest && loudest.id !== spotRef.current.id && top > currentLevel * 1.4 + 0.004;
  if (clearlyLouder && now - spotRef.current.at > 2000) {
    spotRef.current = { id: loudest!.id, at: now };
  } else if (loudest && loudest.id === spotRef.current.id) {
    spotRef.current.at = now;
  }
  const held = remotes.find((p) => p.id === spotRef.current.id) ?? remotes[0];
  const sharer = people.find((p) => p.screenOn);
  const spotlight = sharer ?? held ?? people[0];

  // In a room of five or more, your own tile docks to a small floating view
  // instead of taking a grid slot: you know what you look like, and the room
  // needs the space. Tap it to put it back, tap it there to dock it again.
  const selfP = people.find((p) => p.isSelf);
  const dockable = people.length > 4;
  const dockSelf = dockable && !selfRestored && !!selfP && selfP.id !== spotlight.id;
  const remotesNotSpot = people.filter((p) => !p.isSelf && p.id !== spotlight.id);
  const selfInStrip = dockable && selfRestored && !!selfP && selfP.id !== spotlight.id;
  // The strip packs: every cell is a person or the more-tile, never a blank
  // placeholder. A short last row is just space, not an empty tile.
  const cols = narrow ? 2 : 4;
  const CAP = 4;
  const slotsForRemotes = CAP - (selfInStrip ? 1 : 0);
  const needsMoreTile = !allTiles && remotesNotSpot.length > slotsForRemotes;
  const shownRemotes = allTiles
    ? remotesNotSpot
    : remotesNotSpot.slice(0, Math.max(1, slotsForRemotes - (needsMoreTile ? 1 : 0)));
  const hiddenCount = remotesNotSpot.length - shownRemotes.length;
  // self keeps its own cell at the end of the strip at all times: docking only
  // changes where that cell sits, so its video element is never torn down
  const stripCells = selfP && selfP.id !== spotlight.id ? [...shownRemotes, selfP] : shownRemotes;
  const others = stripCells;

  function enterFullscreen() {
    const el = document.documentElement;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.().catch(() => {});
  }

  function openSheet(kind: "chat" | "minutes" | "live") {
    setSheet(kind);
    setSheetUp(false);
  }

  function closeSheet() {
    setSheet(null);
    setSheetUp(false);
    setDragY(0);
  }

  useEffect(() => {
    // A phone browser's own chrome and the on-screen keyboard are not part of
    // the layout viewport, so 100vh and position:fixed both land under it.
    // Measure the visual viewport and the real control bar instead, and size
    // the shell and the sheet from those numbers.
    const vv = window.visualViewport;
    const root = document.documentElement;
    const sync = () => {
      const h = vv ? vv.height : window.innerHeight;
      root.style.setProperty("--vvh", `${Math.round(h)}px`);
      const bar = document.querySelector<HTMLElement>('[class*="controls"]');
      if (bar) root.style.setProperty("--barh", `${Math.round(bar.getBoundingClientRect().height)}px`);
    };
    sync();
    const ro = new ResizeObserver(sync);
    const bar = document.querySelector<HTMLElement>('[class*="controls"]');
    if (bar) ro.observe(bar);
    vv?.addEventListener("resize", sync);
    vv?.addEventListener("scroll", sync);
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);
    const settle = setTimeout(sync, 350);
    return () => {
      ro.disconnect();
      vv?.removeEventListener("resize", sync);
      vv?.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      window.removeEventListener("orientationchange", sync);
      clearTimeout(settle);
    };
  }, []);

  function dragStart(e: React.PointerEvent) {
    dragRef.current = { startY: e.clientY, active: true, dy: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function dragMove(e: React.PointerEvent) {
    if (!dragRef.current.active) return;
    const dy = Math.max(0, e.clientY - dragRef.current.startY);
    dragRef.current.dy = dy;
    setDragY(dy);
  }
  function dragEnd() {
    if (!dragRef.current.active) return;
    const dy = dragRef.current.dy;
    dragRef.current.active = false;
    if (dy > 90) closeSheet();
    else setDragY(0);
  }

  function flipTheme() {
    setTheme((t) => (t === "dark" ? "light" : "dark"));
  }

  function openBoard() {
    window.open("https://excalidraw.com", "_blank", "noopener");
  }

  function openMinutes() {
    setTab("minutes");
    if (sheet === "minutes") closeSheet();
    else openSheet("minutes");
    void call.writeMinutesNow();
  }

  const blurLabel =
    call.blurMode === "portrait"
      ? "Portrait blur on"
      : call.blurMode === "soft"
        ? "Soft blur on"
        : "Blur background";

  // say which blur is actually running: the model keeps the person sharp,
  // the fallback softens the whole frame
  async function onBlur() {
    const mode = await call.toggleBlur();
    if (mode === "portrait") setToast("Portrait blur on: you stay sharp, the room behind you does not.");
    else if (mode === "soft") setToast("The segmentation model did not load here, so the whole frame is softened.");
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
          <span className={s.topDivider} />
          <div className={s.tools}>
            <button className={s.tool} aria-label="Minutes" onClick={openMinutes}>
              <Sparkle size={17} />
              <span className={s.tip}>Minutes</span>
            </button>
            <button
              className={`${s.tool} ${call.blurOn ? s.toolOn : ""}`}
              onClick={onBlur}
              aria-label={blurLabel}
            >
              <Blur size={17} />
              <span className={s.tip}>{blurLabel}</span>
            </button>
            <button className={s.tool} aria-label="Open Excalidraw" onClick={openBoard}>
              <Board size={17} />
              <span className={s.tip}>Excalidraw</span>
            </button>
            <button className={`${s.tool} ${s.toolDesktop}`} onClick={enterFullscreen} aria-label="Fullscreen">
              <Expand size={17} />
              <span className={s.tip}>Fullscreen</span>
            </button>
            <button className={`${s.tool} ${s.toolDesktop}`} onClick={enterPip} aria-label="Picture in picture">
              <Pip size={17} />
              <span className={s.tip}>Picture in picture</span>
            </button>
            <button className={s.tool} onClick={flipTheme} aria-label="Switch theme">
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
              <span className={s.tip}>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
            </button>
          </div>
          <div className={s.overflowWrap}>
            <button
              className={`${s.overflow} ${toolsOpen ? s.toolOn : ""}`}
              aria-label="More controls"
              aria-expanded={toolsOpen}
              onClick={() => setToolsOpen((v) => !v)}
            >
              <Dots size={18} />
            </button>
            {toolsOpen && (
              <>
                <button className={s.scrim} aria-label="Close menu" onClick={() => setToolsOpen(false)} />
                <div className={`${s.menu} glass`}>
                  <button className={s.menuItem} onClick={() => { setToolsOpen(false); openMinutes(); }}>
                    <Sparkle size={16} />
                    <span className={s.menuLabel}>Minutes</span>
                  </button>
                  <button className={s.menuItem} onClick={() => { setToolsOpen(false); void onBlur(); }}>
                    <Blur size={16} />
                    <span className={s.menuLabel}>Blur</span>
                    <span className={s.menuState}>{call.blurMode === "off" ? "off" : call.blurMode}</span>
                  </button>
                  <button className={s.menuItem} onClick={() => { setToolsOpen(false); openBoard(); }}>
                    <Board size={16} />
                    <span className={s.menuLabel}>Excalidraw</span>
                  </button>
                  <button className={s.menuItem} onClick={() => { setToolsOpen(false); flipTheme(); }}>
                    {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                    <span className={s.menuLabel}>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <div className={s.body}>
        <div className={s.stage}>
          <div className={s.frame}>
            <div className={`${s.stageGrid} ${others.length ? "" : s.stageGridAlone}`}>
              <div className={`${s.spot} ${spotlight.screenOn ? s.spotScreen : ""}`}>
                <Tile
                  p={spotlight}
                  stream={
                    spotlight.isSelf
                      ? (call.previewStream ?? call.localStream) ?? undefined
                      : call.streams[spotlight.id]?.cam
                  }
                  screen={spotlight.isSelf ? undefined : call.streams[spotlight.id]?.screen}
                />
              </div>
              {others.length > 0 && (
                <div
                  ref={stripRef}
                  className={`${s.strip} ${allTiles ? s.stripAll : ""} ${dockSelf ? s.stripWithDock : ""}`}
                  style={{
                    ["--stripCols" as string]: String(Math.min(others.length, 4)),
                    ["--stripColsNarrow" as string]: String(Math.min(others.length, 2)),
                  }}
                >
                  {others.map((p) => (
                    <div
                      className={`${s.stripCell} ${p.isSelf && dockSelf ? s.stripCellDock : ""}`}
                      key={p.id}
                      onClick={p.isSelf && dockable ? () => setSelfRestored(dockSelf) : undefined}
                      role={p.isSelf && dockable ? "button" : undefined}
                      aria-label={p.isSelf && dockSelf ? "Restore my video" : p.isSelf ? "Dock my video" : undefined}
                    >
                      <Tile
                        p={p}
                        stream={
                          p.isSelf ? (call.previewStream ?? call.localStream) ?? undefined : call.streams[p.id]?.cam
                        }
                        screen={p.isSelf ? undefined : call.streams[p.id]?.screen}
                      />
                    </div>
                  ))}
                  {needsMoreTile && (
                    <button
                      className={`${s.stripCell} ${s.moreTile}`}
                      onClick={() => {
                        setAllTiles(true);
                        requestAnimationFrame(() => {
                          if (stripRef.current) stripRef.current.scrollTop = 0;
                        });
                      }}
                    >
                      <span className={s.moreCount}>+{hiddenCount}</span>
                      <span className={s.moreLabel}>more</span>
                    </button>
                  )}
                </div>
              )}
            </div>
            {allTiles && (
              <button
                className={s.showLess}
                onClick={() => {
                  setAllTiles(false);
                  if (stripRef.current) stripRef.current.scrollTop = 0;
                }}
              >
                <Chevron className={s.showLessIcon} />
                show less
              </button>
            )}
          </div>
        </div>

        {sheet !== null && <button className={s.sheetScrim} onClick={closeSheet} aria-label="Close panel" />}
        <aside
          className={`${s.rail} glass ${sheet === null ? s.railClosed : ""} ${sheetUp ? s.railExpanded : ""}`}
          style={{ ["--drag" as string]: `${dragY}px` }}
        >
          <div
            className={s.sheetGrab}
            onPointerDown={dragStart}
            onPointerMove={dragMove}
            onPointerUp={dragEnd}
            onPointerCancel={dragEnd}
          >
            <span className={s.sheetHandle} />
          </div>
          <div className={s.railHead}>
            <button
              className={`${s.tab} ${tab === "chat" ? s.tabOn : ""}`}
              onClick={() => {
                setTab("chat");
                openSheet("chat");
              }}
            >
              <Chat size={14} /> Chat
            </button>
            <button
              className={`${s.tab} ${tab === "transcript" ? s.tabOn : ""}`}
              onClick={() => {
                setTab("transcript");
                openSheet("live");
              }}
            >
              <Dot /> Live
            </button>
            <button
              className={`${s.tab} ${tab === "minutes" ? s.tabOn : ""}`}
              onClick={() => {
                setTab("minutes");
                openSheet("minutes");
              }}
            >
              <Sparkle size={14} /> Minutes
            </button>
            <button
              className={s.railBtn}
              onClick={() => setSheetUp((v) => !v)}
              aria-label={sheetUp ? "Collapse panel" : "Expand panel"}
            >
              <Chevron className={sheetUp ? s.chevDown : ""} />
            </button>
            <button className={s.railBtn} onClick={closeSheet} aria-label="Close panel">
              <Close />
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

      <div className={`${s.controls} ${sheet !== null && sheetUp ? s.controlsHidden : ""}`}>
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
            className={`${s.ctl} ${sheet === "chat" ? s.ctlOn : ""}`}
            aria-label="Chat"
            onClick={() => {
              setTab("chat");
              if (sheet === "chat") closeSheet();
              else openSheet("chat");
            }}
          >
            <Chat />
            <span className={s.tip}>Chat</span>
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
