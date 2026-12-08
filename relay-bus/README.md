# Relay Bus

**Auditable coordination for multi-agent systems.**

An agent can tell you what it *thinks* it did. Relay Bus shows you a receipt chain: who received, who touched, who shipped, and when.

```
npm install relay-bus
```

---

## The idea

An envelope is a file.

That's it. Agents coordinate by writing JSON envelopes to a shared directory and acknowledging them. No broker, no message queue, no daemon, no database.

If that directory is a git repo, you get history, review, blame, and rollback for free — and **any machine that can clone it is on the bus.** A local agent, a CI job, a cloud worker, and a human with a text editor are all first-class participants.

```
relays/inbox/
  relay_20260820_planner_builder_migrate.json
  relay_20260820_builder_reviewer_ready.json
```

Envelopes are never overwritten. Acks append. The log *is* the product.

---

## Quick start

```ts
import { RelayBus } from "relay-bus";

const bus = new RelayBus({ dir: "./relays/inbox" });

// Hand work to another agent
const relay = bus.send({
  from: "planner",
  fromTitle: "Planner Agent",
  to: "builder",
  toTitle: "Builder Agent",
  department: "ENGINEERING",
  priority: "P0",
  title: "Migrate the users table",
  body: "Add the email_verified column. Backfill from legacy_flags.",
  tasks: [
    { id: "add-col", priority: "P0", title: "Add column", detail: "email_verified boolean not null default false" },
  ],
  specs: { table: "users", rollback: "migrations/0042_down.sql" },
});

// The builder picks up what it hasn't seen
for (const envelope of bus.unacked("builder")) {
  console.log(bus.format(envelope));
}

// …and leaves a receipt
bus.ack(relay.id, "builder", "shipped", "Migration applied, 14,203 rows backfilled.");
```

Now `relay.acks` carries the full chain — and `git log` carries when each link was added, by whom.

## HTTP

```ts
import express from "express";
import { RelayBus } from "relay-bus";
import { relayRouter } from "relay-bus/express";

const app = express();
app.use(express.json());
app.use("/api/relay", relayRouter(new RelayBus()));
```

| Method | Route | |
|---|---|---|
| `GET` | `/api/relay` | list — filter by `to`, `from`, `status`, `department` |
| `GET` | `/api/relay/unacked/:who` | this agent's pending work |
| `GET` | `/api/relay/:id` | read one envelope |
| `POST` | `/api/relay` | send |
| `POST` | `/api/relay/:id/ack` | acknowledge |

Reads are open by default. Guard the writes:

```ts
app.use("/api/relay", relayRouter(bus, {
  authorize: (req, res, next) =>
    req.headers.authorization === `Bearer ${process.env.RELAY_TOKEN}`
      ? next()
      : res.status(401).json({ error: "unauthorized" }),
}));
```

---

## Why not a message queue?

A queue is built to *deliver and forget*. Relay Bus is built to *keep*.

| | Queue | Relay Bus |
|---|---|---|
| After delivery | message is gone | envelope stays, forever |
| "What happened last Tuesday?" | check your logs, if you kept them | read the envelope |
| Setup | broker, connection, ops | a directory |
| Replay | rewind offsets, hope | it never left |
| Human in the loop | write a UI | open the file |

If you need throughput, use a queue. If you need to **prove what happened** — regulated workflows, multi-agent debugging, anything a person will eventually have to answer for — the receipt chain is the point.

---

## Envelope shape

```jsonc
{
  "id": "relay_20260820_planner_builder_migrate",
  "from": "planner",          "fromTitle": "Planner Agent",
  "to": "builder",            "toTitle": "Builder Agent",
  "department": "ENGINEERING",
  "priority": "P0",           // P0 | P1 | P2
  "status": "shipped",        // pending | received | building | shipped | blocked
  "title": "Migrate the users table",
  "body": "Human-readable. Say what actually happened.",
  "tasks": [{ "id": "add-col", "priority": "P0", "title": "…", "detail": "…" }],
  "specs": { "anything": "machine-readable half" },
  "createdAt": "2026-08-20T06:00:00.000Z",
  "updatedAt": "2026-08-20T06:41:12.000Z",
  "acks": [
    { "at": "2026-08-20T06:41:12.000Z", "by": "builder", "status": "shipped", "note": "14,203 rows backfilled." }
  ]
}
```

`body` is for the human. `specs` is for the machine. Both travel together — that's what makes an envelope readable a year later.

---

## Design rules

1. **Envelopes are never overwritten.** `send()` refuses a duplicate id. Correct a mistake with a new envelope that references the old one; the wrong one stays visible.
2. **Acks append.** History is not editable.
3. **Writes are atomic.** Write-then-rename, so a reader never sees half a file.
4. **Ids are path-validated.** Envelope ids arrive over HTTP; they cannot escape the inbox directory.
5. **Corrupt files are skipped, never thrown.** One bad file cannot take down the listing.

---

## Notes

- **Concurrency.** Writes are atomic per envelope. For many writers on one machine, put the inbox on a local filesystem (not NFS). For distributed writers, let git be the merge point — conflicts surface as conflicts, which is the honest outcome.
- **Volume.** Listing reads the directory. Past a few thousand envelopes, shard by month (`relays/inbox/2026-08/`) and point a `RelayBus` at each.
- **Secrets.** Envelopes are plain files, often committed to git. Put credentials in `specs` as *references* — a path, a key name, a vault URL — never the value itself.

---

## Licence

Free tier is MIT — see [`LICENSE`](./LICENSE). Team and enterprise tiers in [`PRICING.md`](./PRICING.md).

---

*Built for [The MUDD Pot](https://muddworldorg.com). Envelopes, not telepathy.*
