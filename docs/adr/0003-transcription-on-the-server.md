# 3. Transcribe on the server, not in the browser

Date: 2026-12-13

## Context

The minutes need a transcript. Two ways: the browser's `SpeechRecognition` API, or record audio and send it somewhere for speech-to-text.

## Decision

Each client records its own mic in short chunks and posts them to `/api/transcribe`, which calls Gemini.

## Consequences

- Works in every browser, not only Chromium, and does not stop when the speaker pauses.
- Speaker labels come for free: each mic produces its own lines, so no diarization step is needed.
- Costs one request per speaker per chunk, and depends on a working upload path; a chunk that fails to upload loses that stretch of speech.
- Audio leaves the browser. It goes to our own route and then to Gemini, and is not written to disk on our side. That should be said plainly in the UI, and it is.
