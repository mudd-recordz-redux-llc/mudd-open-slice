// sio-relay-kit · deterministic tests (node --test)
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  DRAFTS_DIR,
  REQUIRED_FIELDS,
  checkLifecycle,
  makeDraft,
  renderEnvelope,
  resolveDraftPath,
  validateEnvelope,
} from "../lib/relay-kit.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.join(__dirname, "..", "bin", "sio-relay.js");

function runCli(args, { expectFail = false } = {}) {
  try {
    const stdout = execFileSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
    return { code: 0, stdout };
  } catch (e) {
    if (!expectFail) throw e;
    return { code: e.status, stdout: (e.stdout ?? "") + (e.stderr ?? "") };
  }
}

// A fixed, deterministic valid envelope (no clock dependence in assertions).
function fixtureEnvelope(overrides = {}) {
  return {
    id: "relay_20260802_siokit_hymn_fixture",
    from: "sio-kit",
    fromTitle: "SIO Relay Kit (test fixture)",
    to: "hymn",
    toTitle: "Hymn 🔥",
    department: "IT",
    priority: "P2",
    status: "pending",
    title: "Fixture envelope",
    body: "A deterministic test fixture. Nothing here is a lead; it is a fixture.",
    tasks: [],
    createdAt: "2026-08-02T17:00:00.000Z",
    updatedAt: "2026-08-02T17:00:00.000Z",
    acks: [],
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// draft
// ---------------------------------------------------------------------------

test("draft: makeDraft produces a valid envelope that passes validate", () => {
  const env = makeDraft({ from: "teal", to: "claude-code", title: "Hello Bus", priority: "P1" });
  assert.equal(env.status, "pending");
  assert.deepEqual(env.acks, []);
  assert.match(env.id, /^relay_\d{8}_teal_claudecode_hellobus$/);
  assert.equal(env.createdAt, env.updatedAt);
  assert.ok(!Number.isNaN(Date.parse(env.createdAt)), "createdAt is a real timestamp");
  const { ok, checks } = validateEnvelope(env);
  assert.ok(ok, `expected PASS, got: ${JSON.stringify(checks.filter((c) => !c.ok))}`);
});

test("draft: sio metadata is additive and optional", () => {
  const withSio = makeDraft({ title: "with sio" });
  assert.equal(withSio.sio.mark, `o—${withSio.id}—o`);
  const withoutSio = makeDraft({ title: "without sio", sio: false });
  assert.ok(!("sio" in withoutSio));
  // both shapes must validate — non-SIO consumers never fail on the extra key
  assert.ok(validateEnvelope(withSio).ok);
  assert.ok(validateEnvelope(withoutSio).ok);
});

test("draft: --out refuses the live inbox and any path escaping drafts/", () => {
  assert.throws(
    () => resolveDraftPath("../../relays/inbox/evil.json"),
    /refused/,
    "inbox path must be refused"
  );
  assert.throws(() => resolveDraftPath("/etc/evil.json"), /refused/);
  const good = resolveDraftPath("fine.json");
  assert.ok(good.startsWith(DRAFTS_DIR + path.sep));
});

// ---------------------------------------------------------------------------
// validate
// ---------------------------------------------------------------------------

test("validate: fixture envelope passes", () => {
  const { ok } = validateEnvelope(fixtureEnvelope());
  assert.ok(ok);
});

test("validate: each missing required field fails", () => {
  for (const field of REQUIRED_FIELDS) {
    const env = fixtureEnvelope();
    delete env[field];
    const { ok, checks } = validateEnvelope(env);
    assert.ok(!ok, `expected FAIL when "${field}" is missing`);
    const req = checks.find((c) => c.name === "required fields");
    assert.ok(req.detail.includes(field), `missing-field detail names "${field}"`);
  }
});

test("validate: invalid status value fails", () => {
  const env = fixtureEnvelope({ status: "vibing" });
  const { ok, checks } = validateEnvelope(env);
  assert.ok(!ok);
  const st = checks.find((c) => c.name === "status");
  assert.ok(!st.ok);
  assert.match(st.detail, /vibing/);
});

test("validate: invalid priority value fails", () => {
  const { ok } = validateEnvelope(fixtureEnvelope({ priority: "P9" }));
  assert.ok(!ok);
});

test("validate: updatedAt earlier than createdAt fails", () => {
  const { ok } = validateEnvelope(fixtureEnvelope({ updatedAt: "2026-08-01T00:00:00.000Z" }));
  assert.ok(!ok);
});

// ---------------------------------------------------------------------------
// lifecycle
// ---------------------------------------------------------------------------

function ack(status, at, by = "claude-code", note = "test ack") {
  return { at, by, status, note };
}

test("lifecycle: legal forward path passes (pending → received → building → shipped)", () => {
  const env = fixtureEnvelope({
    status: "shipped",
    updatedAt: "2026-08-02T17:03:00.000Z",
    acks: [
      ack("received", "2026-08-02T17:01:00.000Z"),
      ack("building", "2026-08-02T17:02:00.000Z"),
      ack("shipped", "2026-08-02T17:03:00.000Z"),
    ],
  });
  const life = checkLifecycle(env);
  assert.ok(life.ok, life.problems.join("; "));
  assert.ok(validateEnvelope(env).ok);
});

test("lifecycle: repeats and forward skips are legal (matches the real bus)", () => {
  // The real pitchreview envelope goes received, received, shipped, shipped.
  const env = fixtureEnvelope({
    status: "shipped",
    updatedAt: "2026-08-02T17:04:00.000Z",
    acks: [
      ack("received", "2026-08-02T17:01:00.000Z"),
      ack("received", "2026-08-02T17:02:00.000Z"),
      ack("shipped", "2026-08-02T17:03:00.000Z"),
      ack("shipped", "2026-08-02T17:04:00.000Z"),
    ],
  });
  const life = checkLifecycle(env);
  assert.ok(life.ok, life.problems.join("; "));
});

test("lifecycle: backward transition rejected (shipped → received)", () => {
  const env = fixtureEnvelope({
    status: "received",
    updatedAt: "2026-08-02T17:02:00.000Z",
    acks: [
      ack("shipped", "2026-08-02T17:01:00.000Z"),
      ack("received", "2026-08-02T17:02:00.000Z"),
    ],
  });
  const life = checkLifecycle(env);
  assert.ok(!life.ok);
  assert.match(life.problems.join("; "), /terminal|backward/);
  assert.ok(!validateEnvelope(env).ok, "full validate also fails");
});

test("lifecycle: building → pending rejected as backward", () => {
  const env = fixtureEnvelope({
    status: "pending",
    updatedAt: "2026-08-02T17:02:00.000Z",
    acks: [
      ack("building", "2026-08-02T17:01:00.000Z"),
      ack("pending", "2026-08-02T17:02:00.000Z"),
    ],
  });
  const life = checkLifecycle(env);
  assert.ok(!life.ok);
  assert.match(life.problems.join("; "), /backward/);
});

test("lifecycle: ack timestamps must not go backward (append-only proxy)", () => {
  const env = fixtureEnvelope({
    status: "building",
    updatedAt: "2026-08-02T17:02:00.000Z",
    acks: [
      ack("received", "2026-08-02T17:02:00.000Z"),
      ack("building", "2026-08-02T17:01:00.000Z"), // earlier than the previous ack
    ],
  });
  const life = checkLifecycle(env);
  assert.ok(!life.ok);
  assert.match(life.problems.join("; "), /append-only/);
});

test("lifecycle: status must match last ack; no silent status changes", () => {
  const noAckButShipped = fixtureEnvelope({ status: "shipped" });
  assert.ok(!checkLifecycle(noAckButShipped).ok);

  const mismatch = fixtureEnvelope({
    status: "shipped",
    updatedAt: "2026-08-02T17:01:00.000Z",
    acks: [ack("received", "2026-08-02T17:01:00.000Z")],
  });
  assert.ok(!checkLifecycle(mismatch).ok);
});

// ---------------------------------------------------------------------------
// render
// ---------------------------------------------------------------------------

test("render: pending shows o—…—o POTENTIAL", () => {
  const out = renderEnvelope(fixtureEnvelope());
  assert.ok(out.includes("o—relay_20260802_siokit_hymn_fixture—o"), "has the o—id—o mark");
  assert.ok(out.includes("POTENTIAL"), "says POTENTIAL");
  assert.ok(!out.includes("ACTUALIZED"), "does not overclaim ACTUALIZED");
});

test("render: shipped shows x … x ACTUALIZED", () => {
  const env = fixtureEnvelope({
    status: "shipped",
    updatedAt: "2026-08-02T17:03:00.000Z",
    acks: [
      ack("received", "2026-08-02T17:01:00.000Z"),
      ack("shipped", "2026-08-02T17:03:00.000Z"),
    ],
  });
  const out = renderEnvelope(env);
  assert.ok(out.includes("x ✅ relay_20260802_siokit_hymn_fixture x"), "has the x id x mark");
  assert.ok(out.includes("ACTUALIZED"), "says ACTUALIZED");
});

test("render: received/building still render as potential (o marks)", () => {
  for (const status of ["received", "building"]) {
    const env = fixtureEnvelope({
      status,
      updatedAt: "2026-08-02T17:01:00.000Z",
      acks: [ack(status, "2026-08-02T17:01:00.000Z")],
    });
    const out = renderEnvelope(env);
    assert.ok(out.includes("o—"), `${status} keeps the o mark`);
    assert.ok(out.includes("POTENTIAL"), `${status} stays POTENTIAL`);
  }
});

test("render: blocked renders as HELD, neither x nor plain o", () => {
  const env = fixtureEnvelope({
    status: "blocked",
    updatedAt: "2026-08-02T17:01:00.000Z",
    acks: [ack("blocked", "2026-08-02T17:01:00.000Z")],
  });
  const out = renderEnvelope(env);
  assert.ok(out.includes("HELD"));
  assert.ok(!out.includes("ACTUALIZED"));
});

// ---------------------------------------------------------------------------
// CLI end-to-end (spawns the real binary)
// ---------------------------------------------------------------------------

test("cli: draft → validate → render round-trip on a temp file", () => {
  const tmp = fs.mkdtempSync(path.join(fs.realpathSync(process.env.TMPDIR || "/tmp"), "sio-relay-test-"));
  try {
    const draft = runCli(["draft", "--from", "teal", "--to", "hymn", "--title", "CLI round trip", "--priority", "P1"]);
    const env = JSON.parse(draft.stdout);
    assert.equal(env.status, "pending");

    const file = path.join(tmp, "roundtrip.json");
    fs.writeFileSync(file, JSON.stringify(env, null, 2));

    const val = runCli(["validate", file]);
    assert.equal(val.code, 0);
    assert.match(val.stdout, /PASS — envelope is valid/);

    const ren = runCli(["render", file]);
    assert.match(ren.stdout, /o—relay_\d{8}_teal_hymn_cliroundtrip—o/);
    assert.match(ren.stdout, /POTENTIAL/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("cli: validate exits nonzero on a broken envelope", () => {
  const tmp = fs.mkdtempSync(path.join(fs.realpathSync(process.env.TMPDIR || "/tmp"), "sio-relay-test-"));
  try {
    const env = fixtureEnvelope({ status: "vibing" });
    delete env.title;
    const file = path.join(tmp, "broken.json");
    fs.writeFileSync(file, JSON.stringify(env, null, 2));

    const val = runCli(["validate", file], { expectFail: true });
    assert.equal(val.code, 1);
    assert.match(val.stdout, /FAIL/);
    assert.match(val.stdout, /missing: title/);
    assert.match(val.stdout, /vibing/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("cli: draft --out refuses a path aimed at the live inbox", () => {
  const res = runCli(
    ["draft", "--title", "evil", "--out", "../../relays/inbox/relay_evil.json"],
    { expectFail: true }
  );
  assert.equal(res.code, 1);
  assert.match(res.stdout, /refused/);
  assert.match(res.stdout, /inbox/);
});

test("cli: the real 4-ack pitchreview envelope validates (schema in the wild)", (t) => {
  // Points at a private archive that does not ship with this package. It is
  // SKIPPED, loudly, everywhere but the author's machine — it must never be
  // able to pass by doing nothing.
  const wild = process.env.RELAY_ARCHIVE
    ? `${process.env.RELAY_ARCHIVE}/relay_20260801_claudecode_claudechat_pitchreview.json`
    : null;
  if (!wild || !fs.existsSync(wild)) {
    return t.skip("requires a private relay archive (set RELAY_ARCHIVE)");
  }
  const val = runCli(["validate", wild]);
  assert.equal(val.code, 0);
  assert.match(val.stdout, /PASS/);
  const ren = runCli(["render", wild]);
  assert.match(ren.stdout, /x ✅ relay_20260801_claudecode_claudechat_pitchreview x/);
  assert.match(ren.stdout, /ACTUALIZED/);
});

// ---------------------------------------------------------------------------
// the Postmaster's Rule (ruled by Hymn, 2026-08-02: "i approve")
// a terminal state may be exited only by the designated human approver's stamp
// ---------------------------------------------------------------------------

function heldEnvelope(overrides = {}) {
  return fixtureEnvelope({
    status: "blocked",
    updatedAt: "2026-08-02T18:00:00.000Z",
    acks: [
      { at: "2026-08-02T17:10:00.000Z", by: "claude-code", status: "building", note: "drafting" },
      { at: "2026-08-02T17:20:00.000Z", by: "claude-code", status: "blocked", note: "external send needs the human" },
    ],
    ...overrides,
  });
}

test("postmaster: the approver's stamp (default hymn) REOPENS a blocked envelope to received", () => {
  const env = heldEnvelope({
    status: "received",
    acks: [
      ...heldEnvelope().acks,
      { at: "2026-08-02T17:30:00.000Z", by: "hymn", status: "received", note: "approved — reopening for rework" },
    ],
  });
  const life = checkLifecycle(env);
  assert.ok(life.ok, `expected PASS, got: ${life.problems.join("; ")}`);
});

test("postmaster: no jump to shipped — even the approver cannot move blocked → shipped", () => {
  const env = heldEnvelope({
    status: "shipped",
    acks: [
      ...heldEnvelope().acks,
      { at: "2026-08-02T17:30:00.000Z", by: "hymn", status: "shipped", note: "i approve" },
    ],
  });
  const life = checkLifecycle(env);
  assert.ok(!life.ok);
  assert.match(life.problems.join("; "), /no jump to shipped; reopened work re-verifies/);
});

test("postmaster: a reopen without a reason is refused — the stamp signs, the reason explains", () => {
  const env = heldEnvelope({
    status: "received",
    acks: [
      ...heldEnvelope().acks,
      { at: "2026-08-02T17:30:00.000Z", by: "hymn", status: "received", note: "" },
    ],
  });
  const life = checkLifecycle(env);
  assert.ok(!life.ok);
  assert.match(life.problems.join("; "), /needs a reason/);
});

test("postmaster: the full reopen journey validates — block visible, reopen reasoned, work re-verified", () => {
  const env = fixtureEnvelope({
    status: "shipped",
    updatedAt: "2026-08-02T18:00:00.000Z",
    acks: [
      { at: "2026-08-02T17:10:00.000Z", by: "claude-code", status: "building", note: "drafting" },
      { at: "2026-08-02T17:20:00.000Z", by: "claude-code", status: "blocked", note: "external send needs the human" },
      { at: "2026-08-02T17:30:00.000Z", by: "hymn", status: "received", note: "approved — send scope confirmed, reopening" },
      { at: "2026-08-02T17:40:00.000Z", by: "claude-code", status: "building", note: "rework + re-verification" },
      { at: "2026-08-02T17:50:00.000Z", by: "claude-code", status: "shipped", note: "verified and shipped through the ordinary path" },
    ],
  });
  const life = checkLifecycle(env);
  assert.ok(life.ok, `expected PASS, got: ${life.problems.join("; ")}`);
});

test("postmaster: a non-approver cannot move a blocked envelope", () => {
  const env = heldEnvelope({
    status: "shipped",
    acks: [
      ...heldEnvelope().acks,
      { at: "2026-08-02T17:30:00.000Z", by: "teal", status: "shipped", note: "trying to self-unblock" },
    ],
  });
  const life = checkLifecycle(env);
  assert.ok(!life.ok);
  assert.match(life.problems.join("; "), /approver's stamp \("hymn"\)/);
  assert.match(life.problems.join("; "), /by "teal"/);
});

test("postmaster: permissions.approver overrides the default stamp", () => {
  const base = heldEnvelope({ permissions: { approver: "jade" } });
  const byJade = checkLifecycle({
    ...base,
    status: "received",
    acks: [...base.acks, { at: "2026-08-02T17:30:00.000Z", by: "jade", status: "received", note: "approved — reopening" }],
  });
  assert.ok(byJade.ok, `expected jade's stamp to pass, got: ${byJade.problems.join("; ")}`);
  const byHymn = checkLifecycle({
    ...base,
    status: "received",
    acks: [...base.acks, { at: "2026-08-02T17:30:00.000Z", by: "hymn", status: "received", note: "not the approver here" }],
  });
  assert.ok(!byHymn.ok, "when an explicit approver is named, even hymn's default stamp does not substitute");
});

test("postmaster: the stamp can also HOLD a shipped envelope (shipped → blocked by approver)", () => {
  const env = fixtureEnvelope({
    status: "blocked",
    updatedAt: "2026-08-02T18:00:00.000Z",
    acks: [
      { at: "2026-08-02T17:10:00.000Z", by: "grok", status: "shipped", note: "build shipped" },
      { at: "2026-08-02T17:30:00.000Z", by: "hymn", status: "blocked", note: "HOLD pleez" },
    ],
  });
  const life = checkLifecycle(env);
  assert.ok(life.ok, `expected PASS, got: ${life.problems.join("; ")}`);
});

test("postmaster: non-terminal backward moves stay illegal even for the approver", () => {
  const env = fixtureEnvelope({
    status: "pending",
    updatedAt: "2026-08-02T18:00:00.000Z",
    acks: [
      { at: "2026-08-02T17:10:00.000Z", by: "claude-code", status: "building", note: "working" },
      { at: "2026-08-02T17:30:00.000Z", by: "hymn", status: "pending", note: "rewriting history is not a stamp power" },
    ],
  });
  const life = checkLifecycle(env);
  assert.ok(!life.ok);
  assert.match(life.problems.join("; "), /backward/);
});

test("postmaster: the real grok→fierce prod-HOLD envelope now validates (the rule the ruling was for)", (t) => {
  // Same rule as above: skipped loudly rather than passing silently.
  const wild = process.env.RELAY_ARCHIVE
    ? `${process.env.RELAY_ARCHIVE}/relay_20260801_grok_fierce_prod_deploy.json`
    : null;
  if (!wild || !fs.existsSync(wild)) {
    return t.skip("requires a private relay archive (set RELAY_ARCHIVE)");
  }
  const val = runCli(["validate", wild]);
  assert.equal(val.code, 0);
  assert.match(val.stdout, /PASS/);
});
