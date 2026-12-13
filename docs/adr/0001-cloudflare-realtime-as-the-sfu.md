# 1. Cloudflare Realtime SFU for media

Date: 2026-12-13

## Context

Every participant's audio and video has to reach everyone else. A mesh of peer connections makes each laptop upload once per person, which dies at about four people. An SFU takes one upload per person and forwards it. The two obvious hosted options are LiveKit Cloud and Cloudflare Realtime.

## Decision

Cloudflare Realtime SFU, on the free allowance.

## Consequences

- LiveKit Cloud now demands a card authorization before it will create a project. Cloudflare's free allowance is 1,000 GB a month of egress, $0.05 per GB after that, and activation was $0 today on a card already on the account. The project had to stay at zero.
- The SFU gives us sessions, tracks and SDP, and nothing else. There is no room concept, no participant list, no data channel between peers. Signalling is ours to build, which is ADR 2.
- The App Secret stays on the server: the browser only talks to `/api/sfu/...`, which forwards an allowlist of operations.
- If this project ever moves to LiveKit, the transport module is the only thing that changes: LiveKit would replace the SFU and the signalling database in one move, at the cost of a card on file.
