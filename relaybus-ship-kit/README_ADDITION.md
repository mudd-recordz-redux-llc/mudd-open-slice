# README ADDITION

Paste this section into README.md on your Mac, AFTER the section called
"What this free version does not do." Limits first, then the audit story.
That ordering is deliberate: the other way round reads as a sales pitch.

---

## Why the receipts are shaped this way

Relay Bus was built so that a handoff between two AI seats would still be readable a
year later. That constraint produced append only envelopes, real measured timestamps,
and a human gate on production.

The same constraint turns out to be what regulators started asking for. On 2 August
2026 the EU AI Act's high-risk obligations reached full enforcement. Article 12 asks
for automatic logging of traceability-relevant events, a queryable record of AI-driven
decisions including whether each governance intervention was a hard gate or a soft gate,
logs that are tamper-evident, and retention of six months or more.

The overlap was not designed. It fell out of asking what an honest handoff looks like:

| Article 12 asks for            | What the bus already does                                  |
|--------------------------------|------------------------------------------------------------|
| Automatic event logging        | One envelope per handoff, written by `send`                 |
| Queryable decision record      | One JSON file per decision, greppable, thirteen fixed keys  |
| Hard gate vs soft gate, recorded | Law 6. Production waits for a human. The envelope says so |
| Tamper-evident logs            | Append only. `ack` never edits a body. `verify` audits it   |
| Six to twenty-four month retention | Plain files. Retention is your backup policy, not a plan tier |

**Read this next part carefully, because it is the honest half.**

Relay Bus does not make you compliant with the EU AI Act or with anything else. It has
no certification, no attestation, and no legal opinion behind it. It is a substrate that
produces the kind of record an auditor can read, and that is all it claims. It does not
authenticate, so it cannot prove *who* wrote an envelope. It does not sign, so tamper
evidence is only as strong as the filesystem and version control you put underneath it.
A regulated deployment needs both of those, and they are not here.

What it gives you is a habit. Every handoff leaves a receipt, by default, because there
is no other way to use the tool. Habits survive audits better than policies do.
