# 3. Transcribe on the server, behind a silence gate

Date: 2026-12-13

## Context

The minutes need a transcript. The browser's `SpeechRecognition` is Chromium-only and stops on its own. Sending every 12 seconds of microphone audio to a model costs quota and, worse, feeds it silence.

## Decision

Record each microphone in 12-second chunks, measure each chunk's loudest moment with an `AnalyserNode`, drop anything below the speech threshold, and send only the rest to Gemini's transcription model.

## Consequences

- Silence never reaches the model, which is where the confident nonsense came from. This was the fix for captions like "I'm going to the store" during a quiet call.
- Speaker labels are free: each microphone produces its own lines, no diarization step.
- Audio does leave the browser: to our own route, then to Gemini, and it is not written to disk on our side.
- One request per speaker per chunk. On a six-person call that is a lot of requests, and the free tier will notice.
