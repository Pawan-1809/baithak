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
  selected,
  pinned,
  onSelect,
  onPin,
  onFullscreen,
}: {
  p: Participant;
  stream?: MediaStream;
  screen?: MediaStream;
  compact?: boolean;
  selected?: boolean;
  pinned?: boolean;
  onSelect?: () => void;
  onPin?: () => void;
  onFullscreen?: () => void;
}) {
  const showing = p.screenOn && screen ? screen : stream;
  return (
    <div
      className={`${s.tile} ${p.isSelf ? s.tileSelf : ""} ${selected ? s.tileSelected : ""}`}
      data-tile={p.id}
      onClick={onSelect}
    >
      <div className={s.tileUnder}>
        <span className={s.initials}>{initials(p.name)}</span>
      </div>
      {showing && <Video stream={showing} muted={p.isSelf} mirror={p.isSelf && !p.screenOn} />}
      <span className={`${s.chip} ${p.micOn ? "" : s.chipMuted}`}>
        {p.micOn ? <Mic size={12} /> : <MicOff size={12} />}
        {p.isSelf ? "You" : p.name}
        {!compact && p.screenOn ? " · presenting" : ""}
      </span>
      {!showing && !p.camOn && (
        <span className={s.tileOffNote}>
          <CamOff size={12} /> Camera off
        </span>
      )}
      {selected && (
        <div className={s.tileMenu} onClick={(e) => e.stopPropagation()}>
          <button className={s.tileBtn} onClick={onPin} aria-label={pinned ? "Unpin" : "Pin"}>
            <Pin size={16} />
            <span>{pinned ? "Unpin" : "Pin"}</span>
          </button>
          <button className={s.tileBtn} onClick={onFullscreen} aria-label="Full screen">
            <Expand size={16} />
            <span>Full screen</span>
          </button>
        </div>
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
    const stored = localStorage.getItem("cove:name");
    const resolved = (fromQuery || stored || "").trim();
    if (resolved) {
      localStorage.setItem("cove:name", resolved);
      setName(resolved);
      return;
    }
    // no name is fine: join as Anonymous
    setName(`Anonymous ${Math.random().toString(36).slice(2, 6)}`);
  }, []);

  if (!name) {
    const walk = () => {
      const chosen = nameDraft.trim() || `Anonymous ${Math.random().toString(36).slice(2, 6)}`;
      localStorage.setItem("cove:name", chosen);
      setName(chosen);
    };
    return (
      <div className={s.gate}>
        <div className={`${s.gateCard} glass`}>
          <span className={s.gateBrand}>Cove</span>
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
            Join room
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
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [fit, setFit] = useState({ w: 0, h: 0 });
  const fitRef = useRef<HTMLDivElement | null>(null);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 900px)");
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const spotRef = useRef({ id: "", at: 0 });
  useEffect(() => {
    if (window.matchMedia("(min-width: 901px)").matches) setSheet((v) => v ?? "chat");
  }, []);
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
      const raw = localStorage.getItem(`cove:pins:${code}`);
      if (raw) setPinned(JSON.parse(raw) as string[]);
    } catch {}
  }, [code]);

  const togglePin = (id: string) => {
    setPinned((prev) => {
      const next = prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id];
      try {
        localStorage.setItem(`cove:pins:${code}`, JSON.stringify(next));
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
  // Google Meet's shape, not ours: one grid of equal tiles, every tile the same
  // size, 16:9, centred with the leftover space as margin. Clicking a tile can
  // pin it (it becomes the stage, everyone else drops into a strip) or take it
  // fullscreen. A screen share pins itself until someone pins something else.
  const pinnedPerson = pinnedId ? people.find((p) => p.id === pinnedId) ?? null : null;
  const sharer = people.find((p) => p.screenOn);
  const pinnedP = pinnedPerson ?? sharer ?? null;
  const gridPeople = pinnedP ? people.filter((p) => p.id !== pinnedP.id) : people;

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

  // measure the stage so tiles can be sized to fit exactly, no scrollbars
  useEffect(() => {
    const el = fitRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setFit({ w: Math.round(r.width), h: Math.round(r.height) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  async function toggleFullscreen(id: string) {
    const el = document.querySelector<HTMLElement>(`[data-tile="${id}"]`);
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await el?.requestFullscreen();
    } catch {
      /* some browsers refuse without a direct gesture */
    }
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
    if (mode === "portrait") setToast("Background blur on.");
    else if (mode === "soft") setToast("Background blur on, soft mode: the background model did not load here.");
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
      setToast("Copy failed. The room code is " + code + ".");
    }
  }

  return (
    <div className={s.shell}>
      <header className={s.top}>
        <span className={s.wordmark}>Cove</span>
        <span className={s.slash}>/</span>
        <span className={s.roomName}>{code}</span>
        <button
          className={`${s.code} ${copied ? s.codeCopied : ""}`}
          onClick={copyLink}
          aria-label={copied ? "Link copied" : "Copy invite link"}
        >
          <Copy size={13} />
          {copied ? "Copied" : "Copy link"}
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
              aria-pressed={call.blurOn}
            >
              <Blur size={17} />
              <span className={s.tip}>{blurLabel}</span>
            </button>
            <button className={s.tool} aria-label="Open Excalidraw" onClick={openBoard}>
              <Board size={17} />
              <span className={s.tip}>Excalidraw</span>
            </button>
            <button className={s.tool} onClick={enterFullscreen} aria-label="Fullscreen">
              <Expand size={17} />
              <span className={s.tip}>Fullscreen</span>
            </button>
            <button className={s.tool} onClick={enterPip} aria-label="Picture in picture">
              <Pip size={17} />
              <span className={s.tip}>Picture in picture</span>
            </button>
            <button
              className={s.tool}
              onClick={flipTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              aria-pressed={theme === "light"}
            >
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
          {call.status === "joining" && !call.error && (
            <div className={s.stageState} role="status" aria-live="polite">
              <p className={s.stageStateText}>Connecting…</p>
            </div>
          )}
          {call.error && (
            <div className={`${s.stageState} ${s.stageStateError}`} role="alert">
              <p className={s.stageStateText}>{call.error}</p>
              <button className="btn" onClick={() => window.location.reload()}>
                Reload
              </button>
            </div>
          )}
          <div className={s.frame}>
            <div className={s.fit} ref={fitRef}>
              {(() => {
                const GAP = 8;
                const AR = 16 / 9;
                // a couple of px of slack: the tiles are px-sized, and rounding
                // must never make the grid one hair taller than the stage
                const availW = Math.max(80, fit.w - 4);
                const availH = Math.max(60, fit.h - 4);
                const tileProps = (p: Participant) => ({
                  p,
                  stream:
                    p.isSelf ? (call.previewStream ?? call.localStream) ?? undefined : call.streams[p.id]?.cam,
                  screen: p.isSelf ? undefined : call.streams[p.id]?.screen,
                  selected: selectedId === p.id,
                  pinned: pinnedP?.id === p.id,
                  onSelect: () => setSelectedId((v) => (v === p.id ? null : p.id)),
                  onPin: () => {
                    setPinnedId((v) => (v === p.id ? null : p.id));
                    setSelectedId(null);
                  },
                  onFullscreen: () => void toggleFullscreen(p.id),
                });

                if (pinnedP && fit.w > 0) {
                  // stage plus strip: strip on the right when the stage is wide,
                  // along the bottom when it is tall
                  const wide = fit.w >= fit.h * 1.15;
                  const others = gridPeople.length;
                  const stripW = wide ? Math.min(240, Math.max(150, Math.round(availW * 0.16))) : 0;
                  const stripH = wide ? 0 : Math.min(132, Math.max(84, Math.round(availH * 0.2)));
                  const mainW = wide ? availW - stripW - GAP : availW;
                  const mainH = wide ? availH : availH - stripH - GAP;
                  // on a wide stage the pinned tile keeps its 16:9 shape; on a
                  // portrait phone it fills the space and crops, like Meet
                  const mainTileW = wide ? Math.min(mainW, mainH * AR) : mainW;
                  const mainTileH = wide ? mainTileW / AR : mainH;
                  const smallW = wide ? stripW : Math.min(stripH * AR, fit.w);
                  const smallH = wide ? Math.min(smallW / AR, (availH - GAP * (others - 1)) / Math.max(1, others)) : smallW / AR;
                  return (
                    <div className={`${s.pinWrap} ${wide ? "" : s.pinWrapNarrow}`}>
                      <div className={s.pinMain} style={{ width: mainW, height: mainH }}>
                        <div className={s.tileBox} style={{ width: mainTileW, height: mainTileH }}>
                          <Tile {...tileProps(pinnedP)} />
                        </div>
                      </div>
                      {others > 0 && (
                        <div
                          className={s.pinStrip}
                          style={wide ? { width: stripW } : { height: stripH }}
                        >
                          {gridPeople.map((p) => (
                            <div
                              className={s.tileBox}
                              key={p.id}
                              style={{ width: wide ? smallW : smallW, height: wide ? smallW / AR : smallH }}
                            >
                              <Tile {...tileProps(p)} compact />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }

                // the grid: pick the column count that gives every tile the
                // largest possible 16:9 area, then size them all the same
                const n = Math.max(1, people.length);
                let best = { cols: 1, rows: n, w: 0, h: 0, area: 0 };
                // Meet spreads people sideways on a wide stage and stacks them
                // on a tall one, so a two-person call is two tiles side by side
                // in landscape and two rows in portrait.
                const landscape = fit.w >= fit.h * 1.15;
                const root = Math.ceil(Math.sqrt(n));
                // one person on a portrait phone fills the stage, cropping the
                // sides, instead of sitting in a 16:9 letterbox
                if (n === 1 && !landscape) {
                  // the tile itself fills the stage and the video crops inside it,
                  // so the name chip stays on screen
                  const th = availH;
                  const tw = availW;
                  return (
                    <div
                      className={s.meetGrid}
                      style={{ gridTemplateColumns: `${Math.floor(tw)}px`, gridAutoRows: `${Math.floor(th)}px` }}
                    >
                      <div className={s.tileBox} key={people[0].id}>
                        <Tile {...tileProps(people[0])} />
                      </div>
                    </div>
                  );
                }
                const from = landscape ? Math.min(n, root) : 1;
                const to = landscape ? n : Math.min(n, root);
                for (let cols = from; cols <= to; cols++) {
                  const rows = Math.ceil(n / cols);
                  const tw = Math.min(
                    (availW - GAP * (cols - 1)) / cols,
                    ((availH - GAP * (rows - 1)) / rows) * AR,
                  );
                  const th = tw / AR;
                  if (tw <= 0 || th <= 0) continue;
                  const area = tw * th;
                  if (area > best.area + 0.5 || (Math.abs(area - best.area) <= 0.5 && rows < best.rows)) {
                    best = { cols, rows, w: tw, h: th, area };
                  }
                }
                return (
                  <div
                    className={s.meetGrid}
                    style={{
                      gridTemplateColumns: `repeat(${best.cols}, ${Math.floor(best.w)}px)`,
                      gridAutoRows: `${Math.floor(best.h)}px`,
                      gap: `${GAP}px`,
                    }}
                  >
                    {people.map((p) => (
                      <div className={s.tileBox} key={p.id}>
                        <Tile {...tileProps(p)} />
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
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
                  No messages yet. Say hello in the box below.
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
                  No transcript yet. It starts on its own when someone speaks.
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
                <div className={s.emptyState}>
                  <p className={s.empty}>
                    No minutes yet. They appear while the call goes on.
                  </p>
                  <button
                    className="btn btn-quiet"
                    onClick={() => void call.writeMinutesNow()}
                    disabled={call.minutesBusy}
                    aria-busy={call.minutesBusy}
                  >
                    {call.minutesBusy ? "Writing…" : "Refresh minutes"}
                  </button>
                </div>
              ))}
          </div>

          {tab === "chat" && (
            <div className={s.composer}>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Message everyone"
                aria-label="Message everyone"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && draft.trim()) {
                    call.sendChat(draft);
                    setDraft("");
                  }
                }}
              />
              <button
                className={s.send}
                aria-label="Send message"
                disabled={!draft.trim()}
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

      <div className={s.toasts} aria-live="polite">{toast && <div className={s.toast}>{toast}</div>}</div>
    </div>
  );
}
