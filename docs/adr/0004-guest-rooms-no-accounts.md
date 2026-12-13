# 4. Guest rooms, no accounts

Date: 2026-12-13

## Context

Meet and Zoom both let someone join a call without an account. Accounts would mean auth, sessions, a database and password resets, all of which is a different project.

## Decision

No accounts. A room is a code. A participant is a display name plus a random id, and access is a LiveKit token scoped to that one room.

## Consequences

- Anyone with the link can join, which is the same trade-off as a Meet link. There is no lobby to admit people, and no way to remove someone from the room short of ending it.
- Nothing identifies a person across meetings, so there is no history, no contacts, no "recent meetings".
- The token still matters: the server signs it for one room, with a TTL, so a leaked token is not a key to everything.
