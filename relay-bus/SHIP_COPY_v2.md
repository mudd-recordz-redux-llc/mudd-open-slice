# RELAY BUS: SHIP COPY v2

Adds the compliance angle to the existing kit. Everything below either replaces or
supplements the corresponding section in v1.

**One rule observed throughout:** nowhere does this copy say Relay Bus makes anyone
compliant with anything. It says the law asks for a shape, and the tool is that shape.
That distinction is legally important and it is also the more persuasive claim, because
it is checkable.

No em dashes.

---

## 0. THE BLANK I COULD FILL

Jingle link, verified:

```
https://suno.com/s/V8OhKphNOpdyiao5
```

Put it in JINGLE.md and as the last line of the README.

---

## 1. WHY THIS ANGLE, IN ONE PARAGRAPH

On 2 August 2026 the EU AI Act's high-risk obligations under Annex III reached full
enforcement. Article 12 requires automatic logging of events relevant to traceability,
a queryable record of AI-driven decisions including whether each governance intervention
was a hard gate or a soft gate, logs that are tamper-evident, and retention of at least
six months, extending to twenty-four for biometric and law enforcement systems.

Read that list again next to the six laws. Append only is tamper-evidence. One JSON file
per handoff is a queryable record. Law 6, gate production on a human approval, is
literally the hard-gate-versus-soft-gate distinction the statute asks you to record.

Relay Bus was not built for the regulation. It arrived at the same shape by asking what
an honest handoff looks like. That is a better story than compliance-driven design and
it should be told that way.

---

## 2. ABOUT BLURB: alternate, compliance-forward

Keep the original for a general audience. Use this one if the repo is being shown to
anyone with the word "risk" or "governance" in their title.

```
The folder your AI sessions hand off through. One JSON envelope per handoff, append
only, human-gated at production. No server, no account. Every action leaves a receipt
you can read a year later.
```

**Extra topics** to add alongside the existing ones:

```
compliance  eu-ai-act  governance  provenance  traceability  tamper-evident
```

---

## 3. NEW README SECTION

Place after "What this free version does not do." That ordering matters: limits first,
then this. Claiming an audit story before admitting the ceiling reads as a sales pitch.
The other way round reads as an engineer being straight with you.

```markdown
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
```

---

## 4. SHOW HN: replacement body

Keep the original title. HN rewards limits stated early and punishes compliance
marketing, so the regulatory bit goes in the middle and stays short.

```
Every agent session starts empty. If you run more than one, you become the integration
layer, carrying state in your head and re-typing it.

Relay Bus is a folder and a thirteen-key JSON schema. One envelope per handoff, append
only, audited by a `verify` command. 400 lines of Python, standard library only,
Python 3.8+, MIT.

Deliberately small. It does not sync (use a folder that already does), does not notify
(run `inbox` at agent startup), does not authenticate (anyone who can read the folder
reads everything), and does not resolve conflicts (two writes make two files, on
purpose). Those four limits are in the README rather than in a FAQ after someone gets
burned.

An unplanned side effect worth mentioning. It was built to make handoffs readable a year
later, which produced append only envelopes and a human gate on production. That is
close to what EU AI Act Article 12 started requiring on 2 August: a queryable record of
AI decisions, hard gates distinguished from soft ones, tamper-evident logs. I did not
build for the regulation and the tool does not make anyone compliant. It has no signing
and no authentication, so tamper evidence is only as strong as the git repo underneath.
But the shape matched, which surprised me, and the README says exactly that including
the parts it cannot do.

[REPO URL]
```

---

## 5. REDDIT: insert paragraph

Drop this into the existing body, after the six laws and before "What it does not do."
Do not restructure the post. The laws are the hook on r/ClaudeAI, not the regulation.

```
One thing I did not plan. I wrote those laws to keep myself honest across sessions,
mostly so I would stop getting progress reports on work that had not happened yet. Then
the EU AI Act's high-risk rules kicked in on 2 August and a few people pointed out that
Article 12 is asking for roughly the same things: a queryable record of decisions, hard
gates marked as distinct from soft gates, logs that cannot be quietly edited. Law 2 is
append only. Law 6 is the hard gate. That was an accident and I am not going to pretend
it was foresight, and the tool does not make anyone compliant with anything, but if you
are staring down an audit trail requirement it might be a cheaper starting point than
whatever you were quoted.
```

---

## 6. THE ENTERPRISE CONVERSATION

For when someone with a governance title asks what it would take. Not a public post,
an email.

```
Relay Bus free does the record. It does not do the proof.

Three things stand between the open version and something you could put in front of an
auditor:

Identity. Envelopes are unauthenticated. Anyone who can write to the folder can write
as anyone. Signing keys per seat fixes this and nothing else does.

Attestation. Append only is a discipline the tool enforces, not a cryptographic
guarantee. A hash chain across envelopes makes retroactive edits detectable rather than
merely discouraged.

Retention. Plain files inherit whatever your backup policy is. Article 12 wants six
months, twenty-four for biometric and law enforcement. That needs write-once storage and
an export an auditor can actually read.

Those three are the paid tier and they are the only things in it. The record itself
stays free and MIT, permanently, because a log you have to pay to keep is not a log you
can trust.
```

---

## 7. LINE BANK: additions

```
The law wants a record you cannot quietly edit. So does anyone who has been lied to by
their own logs.
It was not built for the regulation. It arrived at the same shape.
Append only is the whole feature.
The bus proposes. A person ships. Article 12 calls that a hard gate.
A log you have to pay to keep is not a log you can trust.
Habits survive audits better than policies do.
```

---

## 8. WHAT NOT TO SAY

Worth writing down, because the temptation will be real when someone with a budget asks.

- Do not say "EU AI Act compliant." It is not, nothing is, and compliance is a property
  of a deployment rather than of a library.
- Do not say "tamper-proof." Append only is tamper-*evident*, and only when the folder is
  in version control. Without signing, a determined editor wins.
- Do not say "audit-ready." An auditor wants identity and attestation. Those are the paid
  tier and they are not written yet.
- Do not imply the timing was strategic. It was not, and "we arrived here independently"
  is the stronger claim anyway.

The whole product is a bet that stating limits plainly beats implying capability. The
copy has to hold that line or the product is a lie.

VIVA LA ALTRUISM
