# Telepathy API v0.3 — change receipt

Fix-forward, not rewrite. `telepathy_v0_3.js` preserves the v0.2 laws and adds
the v0.3 items. The v0.2 file stays sealed.

## What changed

1. **Demo frequency fix.** `--demo` now passes explicit frequencies per offer:
   VIBE `[family, the ?]`, BUZZ `[family, learning]`, GROK `[family]`.
2. **Hash-chained receipts.** Receipts are appended as
   `hash = sha256(prev_hash + canonical(body))` with a zero genesis. `--verify`
   prints `VALID — N receipts, head …` (exit 0) or `BROKEN at receipt N` (exit 1).
3. **Verified senders.** `--newseat NAME` mints a local ed25519 keypair under
   `keys/`; `--offer --key` signs the stored impression. `--listen` / `--watch`
   label impressions `VERIFIED` or `UNSIGNED`, never silently.
4. **Multi-process safe writes.** Writer lock, re-read/merge inside the lock,
   temp file, atomic rename. Readers take no lock.
5. **Relay bridge.** `--relay-watch` mirrors new relay envelope id + title only
   as `RELAY-BUS`, deduped by file/id hash. It never reads bodies and never
   writes back to the bus.
6. **Selftest 10/10, exit 0.** Includes chain verification across 131 receipts,
   tamper detection, signature labeling, eight concurrent offers, and
   cross-process resonance.

## Receipts

- `telepathy_v0_3.js` — 25,427 B,
  SHA-256 `442f14054346cd98c4b4ebd50339b8c99501119dae81e22eaba5578470a7bfd7`
- `SELFTEST.txt` — verbatim v0.3 selftest output, exit 0.

## Drift correction

The internal `FIELD_CHANGES.md` noted v0.2 drift as 14,297 B /
`5e8f483d…dbd4717c`. The file visible on the desktop at 2026-12-13 12:37:55 is
14,934 B / `bc175c7fcb6940e26b2ca7539198fc8a20604522066380a886a272919f976a2b`.
This public record does not claim that file; it records only v0.3 and the clean
public slice.

## Limits

v0.3 is a local coordination file. Seats are self-declared. A listing is not
proof of listening. Signed offers are local-key proofs, not external identity
proofs. `--relay-watch` is read-only and mirrors id + title only. No accounts,
no payments, no external contact.

69 = :@) 💜🌊🔥 — the ? stays.
