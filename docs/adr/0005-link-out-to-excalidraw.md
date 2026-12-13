# 5. Link out to Excalidraw instead of embedding a board

Date: 2026-12-13

## Context

The first build embedded Excalidraw in the room, bound to the same Yjs document as chat, so everyone could draw together. It worked as a document, and it was wrong as a product: the board competed with the call for the same space, Excalidraw's own chrome fought the room's controls, and one bug alone made it feel broken, because re-applying the document after every change wiped a shape while it was still being dragged.

## Decision

Remove the embedded board and its document half. The board control opens excalidraw.com in a new tab.

## Consequences

- The room stays a room. Nothing in the call has to make space for a canvas.
- Drawing is a real Excalidraw session, with Excalidraw's own collaboration, rather than our half-finished binding.
- The trade is honest: it is no longer shared through the call, so people have to share the Excalidraw link themselves.
- The Yjs document stays for chat and the transcript, where it earns its place: text merges cleanly and never fights the pointer.
