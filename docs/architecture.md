# Architecture

Baithak is one Next.js app. The browser does the media and the drawing; the server does two jobs: it mints room tokens, and it turns speech into text and text into minutes.

```
                    +------------------------------+
                    |           browser            |
                    |  React UI  ---  LiveKit SDK  |
                    |     |              |         |
                    |  Excalidraw    Yjs doc       |
                    +------+--------------+--------+
                           |              |
              WebRTC media |              | data channel (reliable + lossy)
                           v              v
                    +------------------------------+
                    |        LiveKit Cloud         |
                    |   SFU: forwards each track   |
                    |   to every other participant |
                    +------------------------------+

  browser -- HTTPS --> /api/token       (mints a room-scoped LiveKit token)
  browser -- HTTPS --> /api/transcribe  (audio chunk to text, via Gemini)
  browser -- HTTPS --> /api/minutes     (transcript to summary/actions/dates)
```

## Joining a room

1. The landing page asks for a display name and either creates a room code or takes one.
2. The room page calls `/api/token` with the code and name. The server signs a LiveKit access token with `roomJoin` and `canPublish` grants scoped to exactly that room, and returns the token plus the project URL.
3. The client connects to the SFU, publishes camera and mic (or joins with them off), and subscribes to everyone else.

There are no accounts. Identity is a random id plus the display name the person typed, which is what Meet does for guests too. The token is what stops someone publishing into a room they were not in: the server signs tokens only for the room it is asked about, and the token is scoped to it.

## Media

LiveKit is an SFU (selective forwarding unit): each participant sends one copy of each track up, and the server forwards it to everyone else. With N people that is N uploads instead of the N squared of a peer-to-peer mesh. That is the whole reason to use an SFU, and it is what makes a six-person call with screen share work on a normal connection.

Screen share is a second video track published alongside the camera. The subscriber decides which one to render large; the camera track stays published so the tile can flip back instantly when the share stops.

## Data: one Yjs document per room

Everything that is not media lives in a single Yjs document:

- `board` - a `Y.Map<elementId, ExcalidrawElement>` for the whiteboard
- `chat` - a `Y.Array` of messages
- `transcript` - a `Y.Array` of `{ speaker, text, at }`
- `meta` - room title, start time

Yjs updates travel on a LiveKit data channel (`topic: "doc"`, reliable). Cursors are a separate, lossy channel (`topic: "cursor"`) because a dropped cursor position is worth nothing and a queued one is worse than useless.

**Late joiners.** A Yjs document is only useful if a newcomer can get the whole current state, not just future updates. When a client connects it broadcasts a `sync-request`; existing peers answer with `Y.encodeStateAsUpdate(doc)`, and Yjs merges them idempotently. So the board, the chat history and the transcript are all there for someone who joins ten minutes in. The alternative, replaying every update since the room started, grows without bound; a state snapshot does not.

**Concurrency.** Two people dragging the same rectangle is a real conflict, and Yjs resolves it the same way on every client without a server arbitrating. The board is stored per element, so two people drawing different shapes never block each other, which is the common case on a whiteboard.

## Transcript

Each client records its own microphone in short chunks (about 12 seconds) with `MediaRecorder`, and posts each chunk to `/api/transcribe`. The route sends the audio to Gemini's transcription model and returns plain text. The client appends `{ speaker: myName, text, at }` to the transcript array, so the line lands in everyone's document through the same Yjs channel as everything else.

Recording per speaker is deliberate: the SFU mixes nothing, and doing speech-to-text per microphone keeps speaker labels for free, with no diarization model. The cost is one request per speaker per chunk.

The browser's built-in `SpeechRecognition` is not used: it only exists in Chromium, it stops on its own after a silence, and it ships audio to the browser vendor anyway. Server-side transcription behaves the same in every browser.

## Minutes

Every 90 seconds while the call runs, and once more when the call ends, the client sends the transcript so far to `/api/minutes`. The route asks Gemini for structured output:

```json
{
  "summary": "…",
  "keyPoints": ["…"],
  "actionItems": [{ "owner": "…", "task": "…" }],
  "dates": [{ "what": "…", "when": "…" }],
  "decisions": ["…"]
}
```

The latest response becomes the minutes document, shown in the room and available after the call. It runs on a timer rather than a button because the point is that nobody has to remember to press it.

## Deployment

Vercel, Hobby plan, one project. API routes are serverless functions; there is no database, because a room's state lives in the room and dies with it. No audio or transcript is stored server-side beyond the request that processed it.

Environment variables: `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `GEMINI_API_KEY`.

## Known limits

- Rooms are ephemeral. When the last person leaves, the document is gone. Keeping minutes would need a store, and a decision about where a student's app keeps other people's meeting notes.
- Transcript quality depends on mic quality and on the model; when two people talk over each other, the words land in whichever chunk carried them.
- Free tiers have quotas: LiveKit's free minutes, Gemini's requests per minute, Vercel's function time. A long six-person call will reach them.
