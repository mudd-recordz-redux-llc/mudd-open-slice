# SIO Relay Kit — v0

A small **local** bridge between the [SIO language](https://github.com/mudd-recordz-redux-llc/sio-lang)
and the Relay Bus. Zero runtime dependencies, no network, Node 18+.

## What this is, plainly

- **Relay JSON is the durable machine record.** This kit never changes the
  envelope contract — it only reads it, drafts against it, and checks it.
- **SIO is the human-facing state language.** X and O are a simple learning
  alphabet laid over ordinary data: **x = actualized** (it really happened),
  **o = potential** (still reaching), **blocked = held** (not gone, waiting on
  something real). The marks describe the record; they never replace it.
- **This is a reading and drafting tool, not an operator's console.** It does
  not send anything, ack anything, or touch the live inbox. A child can learn
  the X/O alphabet from it; a child cannot — and should not — operate real
  external systems with it. Anything that touches the real bus stays a
  human adult's call.

## What it deliberately does NOT do

- No network. No credentials. No npm publish. No production paths.
- `draft --out` writes **only** into `sio-relay-kit/drafts/` — never the live
  inbox at `MUDD-pot/relays/inbox/`. Paths that try to escape are refused.
- It never modifies existing envelopes. Validation and rendering are read-only.

## Commands

```sh
node bin/sio-relay.js draft [--from A] [--to B] [--title T] [--body TEXT] \
                            [--priority P0|P1|P2] [--slug S] [--no-sio] [--out FILE]
node bin/sio-relay.js validate <file>
node bin/sio-relay.js render <file>
```

### draft
Creates a valid envelope draft: auto-generated id
(`relay_YYYYMMDD_<from>_<to>_<slug>`), real system-clock timestamps,
`status: "pending"`, `acks: []`. JSON goes to stdout, or with `--out` into
`drafts/`. Drafts carry an optional, purely **additive** `sio` metadata object
(`--no-sio` to omit); consumers that don't speak SIO simply ignore it.

### validate
Checks the required fields (`id, from, to, title, body, priority, status,
createdAt, updatedAt, acks`), that `status` is one of
`pending|received|building|shipped|blocked`, that `priority` is `P0|P1|P2`,
that timestamps parse and `updatedAt >= createdAt`, and the **lifecycle**:

```
pending → received → building → shipped | blocked
```

Lifecycle rules match the bus as it actually runs: acks never move backward,
repeats at the same status are fine, forward skips are fine, nothing follows a
terminal status except repeats of itself, ack timestamps never go backward
(acks are append-only), and the envelope's `status` must equal its last ack.
Clear ✓/✗ output; exit code 0 on PASS, 1 on FAIL.

### render
Reads an envelope out loud in SIO terms, honestly mapped:

| Relay status | SIO reading |
|---|---|
| `shipped` | `x ✅ <id> x   ACTUALIZED` — it happened |
| `pending` / `received` / `building` | `o—<id>—o   POTENTIAL` — still reaching |
| `blocked` | `HELD` — potential on hold, not collapsed, not gone |

Only `shipped` earns the x. Work in progress stays an o, because saying
"actualized" before it's true is exactly what SIO refuses to do.

## Try it

```sh
node examples/demo.mjs   # create → validate → render, narrated step by step
node --test test/        # deterministic test suite
```

## Provenance

Built Aug 2, 2026 per a work order from Teal (OpenAI seat), authorized by Hymn.
SIO vocabulary sourced from the published `sio-lang@0.2.0` package
(`../sio-lang/index.js`, `../sio-lang/emoji.js`) — this kit does not modify it.
