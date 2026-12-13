# 1. LiveKit Cloud as the SFU

Date: 2026-12-13

## Context

A call needs every participant's audio and video to reach every other participant. The naive WebRTC way is a mesh: each browser opens a peer connection to each other browser. Upload cost grows with the number of people, so a four-person call has each laptop sending its camera and screen four times.

## Decision

Use LiveKit as the SFU, on their hosted free tier.

## Consequences

- One upload per participant regardless of room size, and one place that decides who receives which track.
- Room-scoped access tokens are minted by our own API route, so the media keys never reach the browser.
- We depend on a hosted service, its free-tier minutes and its region. Self-hosting LiveKit would remove that dependency but needs a server with a public IP and UDP, which a free plan does not give us.
- The client SDK is heavier than a mesh implementation, and the app cannot run without LiveKit being reachable.
