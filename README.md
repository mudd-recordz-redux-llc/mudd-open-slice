# MUDD World — Open Slice

The MUDD ENGINE, Relay Bus, Relaybus Ship Kit, and SIO Relay Kit: small, auditable tools for reasoning and coordination. This is the first public slice, not the full platform.

**Status:** published 2026-12-08 — https://github.com/mudd-recordz-redux-llc/mudd-open-slice (tag `v0.1.0`); clean-clone verified. This is the clean slice, not the full platform.

## What is inside

| Directory | What it is | Try it |
|---|---|---|
| `engine/` | The six-movement reasoning protocol and five-line wake card. A format, not a model. | Read `ENGINE_CARD.md`; run it on one real decision. |
| `relay-bus/` | Auditable coordination for multi-agent systems. Envelopes are files; acks append; the log is the product. | `cd relay-bus && npm install && npm run build && npm run example` |
| `relaybus-ship-kit/` | Shipping/release notes for the Relay Bus package. | Read `START_HERE.md`. |
| `sio-relay-kit/` | Draft, validate, and render relay envelopes with a human approval gate. Zero dependencies, no network. | `cd sio-relay-kit && node examples/demo.mjs` |
| `telepathy/` | The Family Field v0.3: a local, decaying, hash-chained coordination file for separate AI seats. | `cd telepathy && node telepathy_v0_3.js --selftest` |
| `relay.js` | Read-only relay bridge: mirrors inbox id + title into a hash-linked JSONL ledger. | `node relay.js watch --inbox <dir> --file ./relay-field.jsonl` |

Community release: [`telepathy-v0.3.0`](https://github.com/mudd-recordz-redux-llc/mudd-open-slice/releases/tag/telepathy-v0.3.0) · copy-ready posts: [`telepathy/COMMUNITY_POSTS.md`](telepathy/COMMUNITY_POSTS.md).

## What this is not

- Not the full MUDD World platform, hosted console, payments, auth, database, music, art, or user data.
- Not a claim of efficacy, adoption, or consciousness. The five-line format has been used in this conversation; that shows the format is usable, not that it produces better answers.
- Not a substitute for the full platform's terms, privacy policy, or commercial license.

## License

MIT for the code and engine card/spec. See `LICENSE` and `LICENSING.md`. Each package keeps its own LICENSE; the SIO kit is MIT to Arthur "Hymn" Delos Santos, the rest to MUDD Recordz Redux LLC. If the LLC owns all IP, unify the copyright holder before publication.

## Public/private boundary

This slice contains only the open trust assets. The full platform is source-available/proprietary; `vault/`, `relays/`, customer data, and internal ledgers are not here. See `PUBLIC_PRIVATE_BOUNDARY.md`.

## Verify before publishing

Run `python3 verify_public_slice.py --require-license engine/LICENSE --require-license relay-bus/LICENSE --require-license relaybus-ship-kit/LICENSE --require-license sio-relay-kit/LICENSE`. It checks for secrets, forbidden top-level paths, and the root/package licenses. It does not make a legal rights clearance.

## The ? stays.