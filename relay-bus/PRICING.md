# Relay Bus — Tiers

The core is free and MIT-licensed, permanently. What you pay for is the layer that matters once a *team* depends on the receipt chain: search, retention, compliance, and someone to call.

---

## Free — $0

**MIT licensed. No account, no key, no telemetry.**

- The full envelope core: send, ack, list, unacked, format
- Express router
- Unlimited envelopes, unlimited agents, unlimited machines
- Git-backed history
- Community support (GitHub issues)

Everything in this repository is the free tier. It is not crippled, time-limited, or seat-limited — a solo developer or a small team can run production on it and never pay.

**This is the honest floor.** If Free is all you ever need, that's a success, not a leak.

---

## Team — $29 / month per workspace

For when more than one person has to answer "what happened?"

- **Relay Console** — a web UI over your inbox: search, filter, timeline, per-agent views
- **Full-text search** across envelope bodies, specs, and ack notes
- **Sharded inboxes** — automatic month/quarter partitioning past 5k envelopes
- **Webhooks** — fire on send, ack, or status change (Slack, Discord, PagerDuty)
- **Stall alerts** — notify when a P0 sits unacked past your threshold
- **CLI** — `relay send`, `relay inbox`, `relay ack`, `relay watch`
- Email support, 2 business days

---

## Enterprise — from $500 / month

For workflows that get audited by someone who isn't in the room.

- **Signed envelopes** — cryptographic attestation; tamper-evident chains
- **Immutable retention** — WORM-backed archival with configurable retention windows
- **Audit export** — CSV / JSON / PDF receipt chains for compliance review
- **SSO + RBAC** — SAML/OIDC, per-department read and write scopes
- **Redaction workflow** — remove sensitive content while preserving the chain's integrity and the fact that a redaction occurred
- **Self-hosted or VPC** deployment
- **Commercial licence** for closed-source redistribution
- SLA, named contact, and a migration path off if you ever want one

[Contact for terms.](https://muddworldorg.com)

---

## What each tier is really buying

| | Free | Team | Enterprise |
|---|:---:|:---:|:---:|
| Coordinate agents | ✅ | ✅ | ✅ |
| Keep every receipt | ✅ | ✅ | ✅ |
| **Find** a receipt fast | grep | ✅ Console | ✅ Console |
| Know when work stalls | — | ✅ | ✅ |
| Prove a chain wasn't altered | git | git | ✅ signed |
| Hand it to an auditor | — | export | ✅ certified |
| Someone to call | — | email | ✅ SLA |

---

## Principles

**The free tier is not bait.** No feature is removed from it later. No envelope you write on Free becomes unreadable if you stop paying — they are plain JSON files on your own disk, and that never changes.

**No lock-in by design.** Your data was never in our custody. Cancelling a paid tier removes the console, not your history.

**We charge for the layer above the log, never for the log itself.**
