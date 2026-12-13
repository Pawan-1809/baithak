# Baithak

A video room built from scratch: rooms, camera and mic, screen share, chat with pinned messages, live transcription, and minutes that write themselves while the meeting is still going.

Live: **https://baithak-five-tau.vercel.app**

"Baithak" is Hindi for a sitting, a gathering of people in one place.

## What it does

- **Rooms without accounts.** Make a room, send the link. A blank name joins as "Anonymous".
- **Calls.** Camera, mic, screen share, mute states, mirrored self-view, participant tiles that reflow as people come and go, fullscreen, picture in picture, and a portrait background blur: a segmentation model on the outgoing frames keeps the person sharp and blurs the room behind them, with a plain soft blur as the fallback when the model cannot load.
- **A control layout that knows the device.** The bar carries mic, camera, screen share, chat and leave. Everything occasional (minutes, blur, Excalidraw, fullscreen, picture in picture, theme) sits top right, and on touch it folds into one menu.
- **Chat.** Everyone in the room, kept for late joiners, and pinnable. Pinned messages stay at the top.
- **Live transcript.** Each microphone is transcribed as the call runs, with a silence gate so quiet moments never turn into invented words.
- **Minutes.** Summary, key points, action items with owners, and dates, refreshed every 90 seconds and again when you open the panel.
- **Light and dark**, one set of tokens, dark by default, and a phone layout with the panels as bottom sheets.

## Stack

| Piece | Choice |
| --- | --- |
| Frontend | Next.js (App Router) + TypeScript, hand-written CSS on design tokens |
| Media | Cloudflare Realtime SFU |
| Signalling and shared state | Firebase Realtime Database, carrying a Yjs document |
| Speech to text | Gemini (server side, behind a silence gate) |
| Minutes | Gemini, structured output with a model fallback |
| Hosting | Vercel Hobby |

## Run it locally

```bash
npm install
cp .env.example .env.local   # SFU app id and secret, Gemini key, Firebase database URL
npm run dev
```

Open http://localhost:3000 in two windows: start a room in one, join with the code in the other. Camera and mic are needed to see anything.

## How it fits together

```
browser --WebRTC media--> Cloudflare Realtime SFU --> everyone else
browser --small writes--> Firebase Realtime DB (who is here, what they published, the document)
browser --HTTPS---------> /api/transcribe --> Gemini  (audio chunk to text)
                          /api/minutes    --> Gemini  (transcript to minutes)
```

[Architecture](docs/architecture.md) has the detail. The decisions are in [docs/adr](docs/adr).

## What is tested, and what is not

Tested on the deployed URL with two and three separate browser instances:

- two-way camera and microphone through the SFU, both sides decoding live video at 640x480
- chat arriving across browsers, and pinned messages sorting to the top
- camera blur reaching the other side, screen share showing as "presenting" on the other side, fullscreen
- the phone layout at 390px and 360px, with share, fullscreen and picture in picture hidden on touch
- the chat and minutes sheet on a 390px touch viewport: opens half height, expands to full, collapses, drags down to dismiss, closes on an outside tap, sits above the control bar, lifts above the keyboard
- portrait blur against a real camera frame: the person keeps their detail while the background goes soft, and the far side receives the processed track
- `/api/transcribe` with a real spoken sample: the text came back word for word
- `/api/minutes` with a real transcript: summary, key points, action items with owners and dates, all grounded in what was said

Not tested, and not claimed:

- a real human speaking into a real microphone through the browser path, end to end (the route is proven, the browser path is not)
- a finger on a real phone, and a real camera; the touch and camera tests ran with emulated devices
- picture in picture on a real display
- screen share from a real screen (the test used Chrome's fake capture)
- more than three participants at once, or a long call
- anything on Safari or Firefox

## Limits worth knowing

- Anyone with the room link can join, and the Firebase database is in test mode, so a room code is the only secret. This is a demo, not a product for private meetings.
- Rooms are ephemeral. Nothing is recorded to disk; minutes live under the room in the database.
- Free tiers only. There is no paid path anywhere: if the SFU or the model says no, the room says so and stops.
