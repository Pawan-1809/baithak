"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import s from "./page.module.css";

// room codes read as <word>-<number>, short enough to say out loud
const WORDS = ["bay", "reef", "tide", "dune", "fern", "grove", "moss", "ridge", "stone", "wave"];

function makeCode() {
  const a = WORDS[Math.floor(Math.random() * WORDS.length)];
  const n = Math.floor(100 + Math.random() * 900);
  return `${a}-${n}`;
}

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");

  const room = code.trim().toLowerCase().replace(/\s+/g, "-");
  const canJoin = room.length > 0;

  function start() {
    const q = name.trim() ? `?name=${encodeURIComponent(name.trim())}` : "";
    router.push(`/room/${makeCode()}${q}`);
  }

  function join() {
    if (!canJoin) return;
    const q = name.trim() ? `?name=${encodeURIComponent(name.trim())}` : "";
    router.push(`/room/${room}${q}`);
  }

  return (
    <div className={s.page}>
      <header className={s.top}>
        <span className={s.wordmark}>Cove</span>
        <span className={s.topNote}>No sign-up, no install</span>
      </header>

      <main className={s.main}>
        <div>
          <h1 className={s.title}>
            A room to <em>sit</em> and talk.
          </h1>
          <p className={s.lede}>
            Video, screen share, a whiteboard everyone can draw on, and minutes that write
            themselves while the meeting is still going.
          </p>
          <div className={s.points}>
            <span className={s.point}>
              <span className={s.tick}>01</span>
              <span><b>Board on the call.</b> Excalidraw inside the room, shared live.</span>
            </span>
            <span className={s.point}>
              <span className={s.tick}>02</span>
              <span><b>Minutes without a button.</b> The transcript runs, the summary follows.</span>
            </span>
            <span className={s.point}>
              <span className={s.tick}>03</span>
              <span><b>Nothing to install.</b> Send the link, people click it.</span>
            </span>
          </div>
        </div>

        <section className={`${s.card} frost`}>
          <div className={s.field}>
            <label className={s.label} htmlFor="your-name">Your name</label>
            <input
              id="your-name"
              className="field-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="What should people call you"
              autoComplete="off"
            />
          </div>
          <div className={s.actions}>
            <button className="btn btn-primary" onClick={start}>
              New room
            </button>
          </div>
          <div className={s.or}>or join one</div>
          <div className={s.field}>
            <label className={s.label} htmlFor="room-code">Room code</label>
            <input
              id="room-code"
              className="field-input"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && join()}
              placeholder="bay-412"
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <div className={s.actions}>
            <button className="btn" onClick={join} disabled={!canJoin}>
              Join room
            </button>
          </div>
          <p className={s.foot}>
            The room link is the invite. Anyone with it can join.
          </p>
        </section>
      </main>
    </div>
  );
}
