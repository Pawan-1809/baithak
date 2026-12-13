# Architecture

Baithak is one Next.js app on Vercel. Three services do the work: Cloudflare's Realtime SFU moves media, Firebase's Realtime Database carries signalling and the room document, and Google's Gemini turns speech into text and text into minutes. The App Secret and the API key live on the server only.

```
                      +-------------------------------+
                      |            browser            |
                      |  React UI  ---  WebRTC peers  |
                      |     |                          |
                      |  Yjs doc (chat, transcript)    |
                      +------+---------------+--------+
                             |               |
            media + SDP      |               |  small JSON writes
                             v               v
                +--------------------+   +------------------------+
                | Cloudflare Realtime|   | Firebase Realtime DB   |
                | SFU (media only)   |   | rooms/{code}/peers     |
                |                    |   | rooms/{code}/doc/u     |
                +--------------------+   +------------------------+
                             ^
                             |  App Secret, server side only
                +--------------------+
                | Next.js API routes |
                | /api/sfu/[...path] |
                | /api/transcribe    |--> Gemini (speech to text)
                | /api/minutes       |--> Gemini (transcript to minutes)
                +--------------------+
```

## Why the split

The SFU is a media router, not an application server. It forwards tracks between endpoints, but it does not tell you who is in a room, what they published, or what was said in chat. Something has to hold that, and on a free plan with no server to keep running, a hosted realtime database is the cheapest correct answer.

Firebase holds three things per room: `peers/{peerId}` (name, mute states, and the session id plus track name of each publication), `doc/u` (a log of Yjs updates) and `minutes` (the last generated minutes). Nothing else is stored, and there is no user record anywhere.

## Joining a room

1. The landing page makes a room code like `neem-412`, or takes one.
2. The room page asks `/api/sfu/...` for an SFU session, publishes camera and mic, then writes its own `peers/{peerId}` node with the session id and track names. That node is the room directory.
3. Everyone else watches the directory. For each published track they do not hold yet, they ask their own session to subscribe to that publisher's session and track name, apply the SFU's offer, and answer it.
4. A six-second sweep re-reads the directory and retries anything missing. That is what makes a late joiner, a flaky network, or a peer that reconnected with a new session id recover on its own instead of waiting for a new event.

## Media

Publishing: one `RTCPeerConnection` per participant with the camera and mic as send-only transceivers. The SFU answers with SDP, and from then on the SFU forwards the track to every subscriber.

Subscribing: a second `RTCPeerConnection` per participant receives everything it asked for. The SFU sends an offer, the browser answers, and each returned `mid` is mapped back to the publisher before the remote description is applied, because the `track` event fires during that call.

Screen share is a third publication from the same connection, renegotiated on demand. Camera blur replaces the outgoing video track with a canvas capture of the blurred camera frames, so what other people receive is actually blurred; the camera itself is never re-negotiated.

## The room document

Chat and the transcript are one Yjs document per room, carried as a log of updates in Firebase. Each local change is one write. Remote updates apply idempotently, so two people talking and typing at once merge instead of overwriting. A late joiner starts from the last snapshot plus the updates after it, so joining late costs the same as joining early.

Whoever has the lowest peer id is the scribe: it writes the snapshot every eighty updates and prunes what the snapshot already covers.

## Transcript, and the silence gate

Each client records its own microphone in 12-second chunks with `MediaRecorder`. An `AnalyserNode` measures the loudest moment in the chunk; if the chunk never rises above the speech threshold, it is never sent. This matters: a speech model handed silence does not return nothing, it returns confident nonsense. Gating on the client keeps silence out of the transcript instead of filtering hallucinations out afterwards.

Chunks that do contain speech go to `/api/transcribe`, which asks Gemini's transcription model for the words and nothing else. The result is appended to the transcript as that speaker's line, so speaker labels come from the microphone, not from diarization.

Consecutive duplicate lines are dropped: a person repeating themselves is rare, a model repeating itself on similar audio is not.

## Minutes

Every 90 seconds, and whenever someone presses the Minutes control, the transcript goes to `/api/minutes`. Gemini returns structured JSON: summary, key points, action items with owners, dates, decisions. The route asks for only what the transcript says and tells the model to use "unassigned" rather than invent an owner.

Free-tier models get busy, so the route tries `gemini-3.5-flash`, then `gemini-3.1-flash-lite`, then `gemini-flash-lite-latest`, and only fails when all three do. A failure is shown in the panel; it is never silent.

## Limits

- Rooms are ephemeral by design. When the last person leaves, nothing in the room is needed any more; the minutes for a room stay under `rooms/{code}/minutes` until the database is cleaned.
- The Firebase database is in test mode, which means anyone who knows a room code can read and write that room. That is the same trust model as an unlisted meeting link, and it is the honest description: there is no authentication anywhere in this app.
- Free allowance only. The SFU bills $0.05 per GB after 1,000 GB a month, and the app has no paid path, no retry loop that spends, and no second provider to fall back to. If the SFU refuses, the room says so.
