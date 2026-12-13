# Baithak

A video meeting app built from scratch: rooms, camera and mic, screen share, participant tiles, in-call chat, a shared whiteboard, and automatic AI minutes.

"Baithak" is Hindi for a sitting, a gathering of people in one place.

## What it does

- **Rooms.** Create a room, share the link or the code. No accounts, no sign-up.
- **Calls.** Camera, mic, screen share, mute states, participant tiles that reflow as people join and leave.
- **Whiteboard.** Excalidraw inside the call, shared with everyone in the room. It is a real CRDT document, not a screenshot stream, so two people can draw at the same time and nothing gets lost when the network hiccups.
- **Chat.** In-call messages, visible to everyone in the room, kept for late joiners.
- **AI minutes.** Speech is transcribed as the call runs, and the meeting summary, key points, action items and dates are written automatically while people talk. When the call ends you get a full minutes document you can copy out.

## Stack

| Piece | Choice | Why |
| --- | --- | --- |
| Frontend | Next.js (App Router) + TypeScript | one deployable app for UI and API routes |
| Media | LiveKit Cloud (SFU) | WebRTC that scales past two people without a mesh of peer connections |
| Whiteboard | Excalidraw + Yjs | Excalidraw for the board, Yjs for conflict-free shared state |
| Transport for app data | LiveKit data channels | no second socket server to run |
| Transcript | Gemini audio transcription | works in any browser, not just Chrome |
| Minutes | Gemini | summary, key points, action items, dates from the real transcript |
| Hosting | Vercel (Hobby) | free tier, preview deployments, no card |

## Run it locally

```bash
npm install
cp .env.example .env.local   # fill in the four values
npm run dev
```

Open http://localhost:3000 in two browser windows, start a room in one, join with the code in the other.

## How it fits together

```
browser A --WebRTC media---------+
    |                            +-- LiveKit SFU -- other participants
    +--data channel (Yjs, chat)--+
    |
    +--HTTPS--> /api/transcribe --> Gemini (speech to text)
                /api/minutes    --> Gemini (transcript to minutes)
```

More detail in [docs/architecture.md](docs/architecture.md). The decisions behind it are in [docs/adr](docs/adr).

## Status

Early. The call path, whiteboard, chat, transcript and minutes are built; see the notes at the bottom of the architecture doc for what is tested and what is not.
