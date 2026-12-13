# 2. One Yjs document, carried on LiveKit data channels

Date: 2026-12-13

## Context

The whiteboard, chat and transcript all need to be shared, all need to survive a late joiner, and all need to behave when two people act at once. Options: a socket server of our own, a database with polling, or a CRDT replicated between browsers.

## Decision

One Yjs document per room, synced over LiveKit's data channel. Document updates go on the reliable channel; cursors go on the lossy one.

## Consequences

- No second server to run: the SFU already gives us a broadcast channel to everyone in the room.
- Late joiners ask for `Y.encodeStateAsUpdate` instead of replaying history, so the cost of a join does not grow with the length of the meeting.
- Conflicts resolve the same way on every client without a referee, which is what lets two people draw at once.
- Everything shares one failure mode: if the data channel is down, chat, board and transcript all stop together.
- Yjs updates are binary and opaque to the server, so the server cannot index or moderate the content. That is acceptable here because the server never stores it either.
