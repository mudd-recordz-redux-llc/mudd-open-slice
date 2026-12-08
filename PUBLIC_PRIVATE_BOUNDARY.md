# Public / private boundary

This is the proposed boundary for the open-source program, not a legal determination.

| Layer | Proposed status | Why |
|---|---|---|
| Engine card/spec, Relay Bus, Relaybus Ship Kit, SIO Relay Kit | Open (MIT) | Small, useful, trust-earning; no user data; clear license. |
| Website frontend / public static content | Open after review (MIT/CC) | Credibility and adoption; audit for bundled secrets, private routes, analytics, asset rights. |
| Backend, schema, paid console, auth, payments, AI integrations | Source-available or private | Protects the hosted service, business logic, and commercial features. |
| User data, `vault/`, `relays/inbox`, financial ledgers | Private | Privacy, security, legal, and confidentiality. |
| Music, art, photos, voice, personas, trademarks | Rights review / trademark policy | Mixed ownership, AI terms, likeness, and brand risk. |
| Infra, deployment, secrets | Private | Operational security; publish manifests/recipes, not keys. |

## Why not "everything at once"

- A single push would include secrets, personal data, financial records, and unreviewed assets.
- A permissive license on the platform can create free competitors and undermine the hosted service.
- Content rights are not all held by the same entity or the same tool terms.
- The trust assets are small and strong; open them first and earn the right to open more.

## What would change the boundary

- A clear demand for self-hosting.
- A clean data/asset provenance audit.
- A lawyer-reviewed license and trademark policy.
- A decision to move from hosted service to open-core.