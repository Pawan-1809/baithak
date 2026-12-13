# 2. Firebase Realtime Database carries signalling and the room document

Date: 2026-12-13

## Context

The SFU routes media but knows nothing about rooms. Something has to answer three questions: who is in this room, what did they publish, and what was said in chat. A WebSocket server of our own would mean a second deploy with a process that never sleeps, and every free host that does that either sleeps or charges.

## Decision

Firebase Realtime Database, free Spark plan, as the room directory and as the carrier for the Yjs document.

## Consequences

- Presence, the track directory and the document all ride one service that is already realtime, with `onDisconnect` removing a peer that closes the tab.
- The document is a log of Yjs updates plus a periodic snapshot, so a late joiner pays the same as an early one instead of replaying the meeting.
- Firebase is a second vendor and a second quota. It also means the room is public to anyone who knows the code, because the database is in test mode and the app has no authentication.
- LiveKit would have given us both pieces (SFU plus data channels) in one service. That is the trade we made to avoid a card.
