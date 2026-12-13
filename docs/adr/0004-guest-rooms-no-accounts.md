# 4. Guest rooms, no accounts

Date: 2026-12-13

## Context

Meet and Zoom both let someone join without an account. Accounts would mean auth, sessions, a database of people, password resets, and a privacy policy that says what we store. That is a different project.

## Decision

No accounts. A room is a code. A participant is a display name plus a random id, and an empty name becomes "Anonymous" with a random suffix.

## Consequences

- Anyone with the link can join. Same trade as a Meet link, and worth saying out loud in the README.
- Nothing identifies a person across meetings: no history, no contacts, no recent rooms.
- Pinned chat messages live in the browser, not on a server, because there is no server-side identity to attach them to.
