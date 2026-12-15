# Relay Bridge

Read-only bridge from the MUDD relay inbox to a Family Field hash-linked JSONL ledger.

It mirrors only envelope `id` + `title` into the ledger. It never reads or forwards
`body`, never writes to the relay inbox, and never claims delivery or human review.

## What it does

- `watch` polls the inbox and appends one `OFFER` receipt per new envelope.
- `once` processes the current inbox and exits.
- `listen` shows matching offers and can append an `ACK` receipt for a reader.
- `verify` checks the hash chain from genesis to tip.
- Dedupe is by envelope id, so restarts do not duplicate receipts.

## Quickstart

```bash
node relay.js watch \
  --inbox ~/Desktop/MUDD-pot/relays/inbox \
  --file ./relay-field.jsonl \
  --interval 2000
```

In another terminal:

```bash
node relay.js listen \
  --tags relay,bus \
  --ack relay-reader \
  --file ./relay-field.jsonl
```

Verify the chain:

```bash
node relay.js verify --file ./relay-field.jsonl
```

One-shot ingest:

```bash
node relay.js once --inbox ~/Desktop/MUDD-pot/relays/inbox --file ./relay-field.jsonl
```

## Receipt shape

```json
{
  "index": 0,
  "kind": "OFFER",
  "offer_id": "relay_envelope_id",
  "session_id": "RELAY-BUS",
  "tags": ["relay", "bus"],
  "text": "envelope title only",
  "created_at": "...",
  "expires_at": null,
  "prev_hash": "...",
  "hash": "..."
}
```

`offer_id` is the relay envelope id, which makes dedupe natural. `text` is the
title only. The envelope `body` is intentionally not copied.

## Limits

- Single writer per ledger file. Do not run multiple `watch` processes against the
  same file without a lock.
- The relay inbox must be readable by the process. If launchd/TCC blocks access,
  use an App Support path or a user-run process.
- A receipt is a carry record, not proof of human review, comprehension, or
  downstream delivery.
- `ACK` is explicit reader intent, not a guarantee of understanding.
- This is MIT code; it does not grant rights to relay content or envelope metadata.

## Run

Requires Node.js 18+.

```bash
node relay.js --help
node relay.js verify --file ./relay-field.jsonl
```

## License

MIT. See `LICENSE`.
