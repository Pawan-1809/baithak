"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import s from "./page.module.css";

function makeCode() {
  const words = ["neem", "raag", "chai", "baag", "dhoop", "kalai", "mehfil", "kothi", "saanjh"];
  const a = words[Math.floor(Math.random() * words.length)];
  const n = Math.floor(100 + Math.random() * 900);
  return `${a}-${n}`;
}

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");

  function start() {
    const room = makeCode();
    const q = name.trim() ? `?name=${encodeURIComponent(name.trim())}` : "";
    router.push(`/room/${room}${q}`);
  }

  function join() {
    const room = code.trim().toLowerCase().replace(/\s+/g, "-");
    if (!room) return;
    const q = name.trim() ? `?name=${encodeURIComponent(name.trim())}` : "";
    router.push(`/room/${room}${q}`);
  }

  return (
    <div className={s.page}>
      <header className={s.top}>
        <span className={s.wordmark}>Baithak</span>
        <span className={s.topNote}>no sign-up, no install</span>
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
            <div className={s.label}>Your name</div>
            <input
              className={s.input}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="What should people call you"
              autoComplete="off"
            />
          </div>
          <div className={s.actions}>
            <button className="btn btn-primary" onClick={start}>
              Start a room
            </button>
          </div>
          <div className={s.or}>or join one</div>
          <div className={s.field}>
            <div className={s.label}>Room code</div>
            <input
              className={s.input}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && join()}
              placeholder="neem-412"
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <div className={s.actions}>
            <button className="btn" onClick={join}>
              Join
            </button>
          </div>
          <p className={s.foot}>
            The room link is the invite. Whoever has it can walk in.
          </p>
        </section>
      </main>
    </div>
  );
}
