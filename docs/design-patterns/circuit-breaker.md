# Circuit Breaker

**Category** — Resilience (stability pattern)

## Intent

Limit repeated writes to an unavailable API while the user continues editing. The breaker protects only `PUT /documents/:id` for the current editor session. Loading a CV, saving a named revision and exporting a PDF operate independently.

## Participants

| Participant | Responsibility |
|---|---|
| [CircuitBreaker](../../apps/web/src/shared/lib/circuit-breaker.ts) | Counts consecutive failures, blocks calls during cooldown and admits one recovery attempt. |
| [useAutosave](../../apps/web/src/features/editor/save/use-autosave.ts) | Owns one breaker per open document, classifies failures and schedules the next save with the latest content and version. |
| [editorApi.save](../../apps/web/src/features/editor/editor-api.ts) | Sends the versioned update and returns the saved document. |
| [EditorLayout](../../apps/web/src/features/editor/EditorLayout.tsx) | Explains why autosave paused and warns users to keep the tab open. |

## State transitions

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> Closed: Successful save resets the count
    Closed --> Open: Third consecutive availability failure
    Open --> HalfOpen: 30 seconds elapsed
    HalfOpen --> Open: Probe fails again
    HalfOpen --> Closed: Save succeeds or API returns a business error
```

Network failures and HTTP 500, 502, 503 and 504 responses count toward the threshold. An ordinary validation response breaks the streak. HTTP 409 stops saving for the session to protect changes from another tab.

## Example

If an edit at 0 s triggers a save at 2 s and the server immediately responds with 503, automatic retries follow at 12 s and 22 s. After the third failure the editor shows **Autosave paused**. An edit at 40 s changes the pending content without moving the recovery deadline. At 52 s the next save tests recovery with the latest draft. If Undo has already restored the saved content, no write is needed.

## Trade-offs and verification

A short outage may clear before the cooldown expires. The draft stays in memory, so leaving during the pause can discard edits. The editor asks for confirmation before navigating away. The breaker does not provide persistent offline storage.

[Unit tests](../../apps/web/src/shared/lib/circuit-breaker.test.ts) cover the threshold, cooldown, concurrent probes and recovery. [Editor tests](../../apps/web/src/features/editor/save/autosave.test.tsx) simulate HTTP errors and network outages with a mock API and controlled timers.
