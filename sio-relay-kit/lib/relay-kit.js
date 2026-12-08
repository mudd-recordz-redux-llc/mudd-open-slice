// sio-relay-kit · lib/relay-kit.js
// Core logic for draft / validate / render. Zero runtime dependencies.
//
// The Relay JSON file is the durable machine record. SIO's x/o marks are a
// human-facing reading layer on top — they never change the record.

import path from "node:path";
import { fileURLToPath } from "node:url";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const REQUIRED_FIELDS = [
  "id", "from", "to", "title", "body",
  "priority", "status", "createdAt", "updatedAt", "acks",
];

export const STATUSES = ["pending", "sent", "received", "building", "shipped", "blocked"];
export const PRIORITIES = ["P0", "P1", "P2"];

// Lifecycle rank: forward-only. The wild bus repeats statuses and sometimes
// skips a stage (the real pitchreview envelope goes received -> shipped), so
// the honest rule is: never move BACKWARD, and after a terminal status
// (shipped/blocked) only repeats of that same status are allowed.
//
// THE SHIPPED COLLISION (paper 24, 2026-09-01)
// -------------------------------------------
// "shipped" was doing two jobs: "it has left my hands" (dispatch) and "the work
// is done" (completion). Agents wrote the first meaning; this checker enforced
// the second, and 25 envelopes looked like breaches of the Postmaster's Rule
// when not one of them was. The words are now split:
//
//   sent     — dispatch. It left the sender. NOT terminal; a reply is expected.
//   shipped  — completion. The work is finished. Terminal.
//
// New envelopes use "sent" for dispatch. Historical envelopes that used
// "shipped" in the postal sense are NOT rewritten — the acks are append-only
// and rewriting them to look clean would be the exact dishonesty this kit
// exists to prevent. They are recognised instead: see LEGACY POSTAL below.
const RANK = { pending: 0, sent: 1, received: 2, building: 3, shipped: 4, blocked: 4 };
const TERMINAL = new Set(["shipped", "blocked"]);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const KIT_ROOT = path.resolve(__dirname, "..");
export const DRAFTS_DIR = path.join(KIT_ROOT, "drafts");

// ---------------------------------------------------------------------------
// draft
// ---------------------------------------------------------------------------

export function slugify(s, fallback = "draft") {
  const slug = String(s ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 24);
  return slug || fallback;
}

function addressSlug(s, fallback) {
  return slugify(s, fallback);
}

/**
 * Build a valid relay envelope draft. Timestamps come from the real system
 * clock (`new Date()`), never estimated. Status always starts "pending",
 * acks always start [].
 */
export function makeDraft(opts = {}) {
  const now = new Date(); // real clock — the only source of time here
  const iso = now.toISOString();
  const ymd = iso.slice(0, 10).replace(/-/g, "");

  const from = opts.from || "sio-kit";
  const to = opts.to || "hymn";
  const title = opts.title || "Untitled relay draft";
  const body = opts.body || "(draft body — say what is VERIFIED vs. what is a lead)";
  const priority = opts.priority || "P2";

  if (!PRIORITIES.includes(priority)) {
    throw new Error(`priority must be one of ${PRIORITIES.join("|")} (got "${priority}")`);
  }

  const slug = slugify(opts.slug ?? title, "draft");
  const id = `relay_${ymd}_${addressSlug(from, "from")}_${addressSlug(to, "to")}_${slug}`;

  const envelope = {
    id,
    from,
    fromTitle: opts.fromTitle || from,
    to,
    toTitle: opts.toTitle || to,
    department: opts.department || "IT",
    priority,
    status: "pending",
    title,
    body,
    tasks: [],
    createdAt: iso,
    updatedAt: iso,
    acks: [],
  };

  // Optional, purely additive SIO metadata. Consumers that don't speak SIO
  // simply ignore this key — it must never make anyone fail.
  if (opts.sio !== false) {
    envelope.sio = {
      alphabet: "x = actualized · o = potential",
      mark: `o—${id}—o`,
      note: "SIO is a human reading layer; this JSON stays the machine record.",
    };
  }

  return envelope;
}

/**
 * Resolve an --out argument to a safe path inside sio-relay-kit/drafts/.
 * Drafts NEVER land in the live relay inbox — or anywhere else outside
 * the drafts folder. Throws on any escape attempt.
 */
export function resolveDraftPath(outArg) {
  let name = String(outArg);
  if (!name.endsWith(".json")) name += ".json";
  const resolved = path.resolve(DRAFTS_DIR, name);
  if (resolved !== DRAFTS_DIR && !resolved.startsWith(DRAFTS_DIR + path.sep)) {
    const looksLikeInbox = /relays[\\/]/.test(String(outArg)) || /inbox/.test(String(outArg));
    throw new Error(
      looksLikeInbox
        ? `refused: drafts never go to the live inbox. They land only in ${DRAFTS_DIR}`
        : `refused: drafts land only in ${DRAFTS_DIR} (got a path that escapes it)`
    );
  }
  return resolved;
}

// ---------------------------------------------------------------------------
// validate
// ---------------------------------------------------------------------------

function parseableDate(s) {
  return typeof s === "string" && !Number.isNaN(Date.parse(s));
}

/**
 * Lifecycle check over a static envelope:
 *   pending -> received -> building -> shipped | blocked
 * Rules (matched to the bus as it actually runs):
 *   - ack statuses never move backward in rank;
 *   - repeats at the same status are fine (the real bus does this);
 *   - forward skips are fine (the real bus does this too);
 *   - after shipped/blocked, only repeats of that same status —
 *     EXCEPT under the Postmaster's Rule (ruled by Hymn 2026-08-02,
 *     reconciled across windows and re-stamped: "approved"):
 *       · the stamp can HOLD anything — any terminal exit TO "blocked"
 *         by the approver is legal (e.g. shipped → blocked, the real
 *         Aug 1 prod HOLD);
 *       · the stamp can REOPEN only to "received" — blocked → received
 *         by the approver, and the reopening ack MUST carry a reason in
 *         its note. Reopened work re-travels building and ordinary
 *         verification; there is no jump from blocked to shipped, for
 *         anyone. The original block stays permanently visible.
 *     Approver = envelope.permissions.approver, default "hymn". The
 *     human gate is mechanical, not behavioral: manners enforced by code.
 *   - ack timestamps never go backward (static proxy for append-only);
 *   - envelope.status must equal the last ack's status ("pending" if no acks).
 */
export function checkLifecycle(env) {
  const problems = [];
  const notes = [];
  const acks = Array.isArray(env.acks) ? env.acks : [];
  const declaredApprover =
    env.permissions && typeof env.permissions.approver === "string" && env.permissions.approver;
  const approver = declaredApprover || "hymn";
  if (!declaredApprover) {
    notes.push(
      `approver: none declared in permissions.approver — falling back to "${approver}". ` +
        `A default is not a decision; declare it on new envelopes.`,
    );
  }

  let prev = "pending";
  let prevAt = null;
  let prevBy = null;

  acks.forEach((ack, i) => {
    const n = i + 1;
    if (ack == null || typeof ack !== "object") {
      problems.push(`ack ${n}: not an object`);
      return;
    }
    const st = ack.status;
    if (!STATUSES.includes(st)) {
      problems.push(`ack ${n}: status "${st}" is not one of ${STATUSES.join("|")}`);
      return;
    }
    if (TERMINAL.has(prev) && st !== prev) {
      const hasReason = typeof ack.note === "string" && ack.note.trim().length > 0;
      // LEGACY POSTAL — see THE SHIPPED COLLISION above.
      // A DIFFERENT party acknowledging receipt after a "shipped" is delivery,
      // not a reversal: the sender meant "sent". Recorded as a note so it stays
      // visible and countable, but it is not a breach of the Postmaster's Rule,
      // because there was no rule against being understood.
      if (prev === "shipped" && st === "received" && ack.by && prevBy && ack.by !== prevBy) {
        notes.push(
          `ack ${n}: LEGACY POSTAL — "shipped" by "${prevBy}" read as dispatch, ` +
            `"received" by "${ack.by}" is delivery. Use "sent" for dispatch on new envelopes.`,
        );
      } else if (ack.by !== approver) {
        problems.push(
          `ack ${n}: "${prev}" is terminal — only the approver's stamp ("${approver}") can move it, got "${st}" by "${ack.by}"`,
        );
      } else if (st === "blocked") {
        // the stamp can HOLD anything — legal
      } else if (prev === "blocked" && st === "received") {
        if (!hasReason) {
          problems.push(
            `ack ${n}: a reopen (blocked → received) needs a reason in "note" — the stamp signs, the reason explains`,
          );
        }
      } else {
        problems.push(
          `ack ${n}: the stamp can HOLD (→ blocked) or REOPEN (blocked → received), never "${prev}" → "${st}"` +
            (prev === "blocked" && st === "shipped"
              ? " — no jump to shipped; reopened work re-verifies"
              : ""),
        );
      }
    } else if (RANK[st] < RANK[prev]) {
      problems.push(`ack ${n}: lifecycle moves backward (${prev} → ${st})`);
    }
    if (!parseableDate(ack.at)) {
      problems.push(`ack ${n}: "at" is not a parseable timestamp`);
    } else if (prevAt !== null && Date.parse(ack.at) < Date.parse(prevAt)) {
      problems.push(`ack ${n}: timestamp goes backward — acks are append-only`);
    } else {
      prevAt = ack.at;
    }
    if (typeof ack.by !== "string" || !ack.by) {
      problems.push(`ack ${n}: missing "by" (who acked)`);
    }
    prev = st;
    prevBy = typeof ack.by === "string" ? ack.by : null;
  });

  if (acks.length === 0) {
    if (env.status !== "pending") {
      problems.push(`status is "${env.status}" but acks are empty — a status change without an ack`);
    }
  } else {
    const last = acks[acks.length - 1];
    if (last && typeof last === "object" && STATUSES.includes(last.status) && env.status !== last.status) {
      problems.push(`status "${env.status}" does not match last ack status "${last.status}"`);
    }
  }

  return { ok: problems.length === 0, problems, notes };
}

/**
 * Full validation. Returns { ok, checks } where checks is a list of
 * { name, ok, detail } suitable for printing pass/fail lines.
 */
export function validateEnvelope(env) {
  const checks = [];
  const push = (name, ok, detail) => checks.push({ name, ok, detail });

  if (env == null || typeof env !== "object" || Array.isArray(env)) {
    push("shape", false, "envelope must be a JSON object");
    return { ok: false, checks };
  }

  const missing = REQUIRED_FIELDS.filter((f) => !(f in env) || env[f] === null || env[f] === undefined);
  push(
    "required fields",
    missing.length === 0,
    missing.length === 0
      ? `all present (${REQUIRED_FIELDS.length}/${REQUIRED_FIELDS.length})`
      : `missing: ${missing.join(", ")}`
  );

  const stringFields = ["id", "from", "to", "title", "body"];
  const badStrings = stringFields.filter((f) => f in env && (typeof env[f] !== "string" || env[f].length === 0));
  push(
    "string fields",
    badStrings.length === 0,
    badStrings.length === 0 ? "id/from/to/title/body are non-empty strings" : `not non-empty strings: ${badStrings.join(", ")}`
  );

  const statusOk = STATUSES.includes(env.status);
  push("status", statusOk, statusOk ? `"${env.status}" is legal` : `"${env.status}" is not one of ${STATUSES.join("|")}`);

  const prioOk = PRIORITIES.includes(env.priority);
  push("priority", prioOk, prioOk ? `"${env.priority}" is legal` : `"${env.priority}" is not one of ${PRIORITIES.join("|")}`);

  const createdOk = parseableDate(env.createdAt);
  const updatedOk = parseableDate(env.updatedAt);
  const orderOk = createdOk && updatedOk && Date.parse(env.updatedAt) >= Date.parse(env.createdAt);
  push(
    "timestamps",
    createdOk && updatedOk && orderOk,
    !createdOk ? "createdAt does not parse"
      : !updatedOk ? "updatedAt does not parse"
      : !orderOk ? "updatedAt is earlier than createdAt"
      : "createdAt/updatedAt parse; updatedAt >= createdAt"
  );

  const acksIsArray = Array.isArray(env.acks);
  push("acks", acksIsArray, acksIsArray ? `array with ${env.acks.length} ack(s)` : "acks must be an array");

  if (statusOk && acksIsArray) {
    const life = checkLifecycle(env);
    push(
      "lifecycle",
      life.ok,
      life.ok
        ? "pending → received → building → shipped|blocked holds; acks append-only; stamp may HOLD or REOPEN-to-received only"
        : life.problems.join("; ")
    );
  }

  return { ok: checks.every((c) => c.ok), checks };
}

// ---------------------------------------------------------------------------
// render
// ---------------------------------------------------------------------------

/**
 * Render an envelope in SIO terms, honestly:
 *   shipped                     -> x <glyph> <id> x   ACTUALIZED
 *   pending/received/building   -> o—<id>—o           POTENTIAL (still reaching)
 *   blocked                     -> HELD (potential on hold — not collapsed, not gone)
 */
export function sioStatusLine(env) {
  const id = env.id ?? "(no id)";
  switch (env.status) {
    case "shipped":
      return `x ✅ ${id} x   ACTUALIZED — shipped. It happened; the record is real.`;
    case "pending":
      return `o—${id}—o   POTENTIAL — pending (uncollapsed — reaching; nobody has picked it up yet)`;
    case "received":
      return `o—${id}—o   POTENTIAL — received (someone is holding it, not done yet)`;
    case "building":
      return `o—${id}—o   POTENTIAL — building (taking shape, still not actualized)`;
    case "blocked":
      return `⛔ ${id}   HELD — blocked. Potential on hold: not collapsed to x, not gone. Something real is in the way.`;
    default:
      return `? ${id}   UNKNOWN status "${env.status}" — cannot map to x/o honestly`;
  }
}

export function renderEnvelope(env) {
  const lines = [];
  const acks = Array.isArray(env.acks) ? env.acks : [];

  lines.push("── SIO RELAY RENDER ──────────────────────────────");
  lines.push(sioStatusLine(env));
  lines.push("");
  lines.push(`  from : ${env.fromTitle || env.from}`);
  lines.push(`  to   : ${env.toTitle || env.to}`);
  lines.push(`  title: ${env.title}`);
  lines.push(`  prio : ${env.priority}   born: ${env.createdAt}   last touch: ${env.updatedAt}`);
  lines.push("");
  lines.push("  body:");
  for (const bodyLine of String(env.body ?? "").split("\n")) {
    lines.push(`    ${bodyLine}`);
  }
  lines.push("");
  if (acks.length === 0) {
    lines.push("  acks: none yet — the envelope is still reaching.");
  } else {
    lines.push(`  acks (${acks.length}):`);
    acks.forEach((ack, i) => {
      const note = typeof ack.note === "string" && ack.note.length > 72
        ? ack.note.slice(0, 72) + "…"
        : ack.note ?? "";
      lines.push(`    ${i + 1}. [${ack.status}] by ${ack.by} at ${ack.at}${note ? ` — ${note}` : ""}`);
    });
  }
  lines.push("");
  lines.push("  alphabet: x = actualized (it happened) · o = potential (still reaching) · blocked = held");
  lines.push("  the JSON file stays the machine record; these marks are just how we read it out loud.");
  lines.push("──────────────────────────────────────────────────");
  return lines.join("\n");
}
