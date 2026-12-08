#!/usr/bin/env node
// sio-relay-kit · bin/sio-relay.js
// LOCAL bridge between the SIO language and the Relay Bus. v0 prototype.
// No network. No publishing. No production paths. Drafts never touch the inbox.

import fs from "node:fs";
import path from "node:path";
import {
  DRAFTS_DIR,
  PRIORITIES,
  STATUSES,
  makeDraft,
  renderEnvelope,
  resolveDraftPath,
  validateEnvelope,
} from "../lib/relay-kit.js";

const USAGE = `sio-relay — SIO Relay Kit v0 (local prototype)

USAGE
  sio-relay draft [--from A] [--to B] [--title T] [--body TEXT]
                  [--priority P0|P1|P2] [--slug S] [--no-sio] [--out FILE]
      Create a valid relay envelope draft. JSON goes to stdout, or with
      --out FILE into ${DRAFTS_DIR}
      (drafts NEVER go to the live relay inbox).

  sio-relay validate <file>
      Check required fields (${"id, from, to, title, body, priority, status, createdAt, updatedAt, acks"}),
      status ∈ ${STATUSES.join("|")}, priority ∈ ${PRIORITIES.join("|")},
      timestamps, and the lifecycle (pending → received → building → shipped|blocked,
      append-only acks). Exit 0 on PASS, 1 on FAIL.

  sio-relay render <file>
      Read an envelope out loud in SIO terms:
        shipped → x … x ACTUALIZED · pending/received/building → o—…—o POTENTIAL · blocked → HELD

  sio-relay help
      This text.
`;

function parseFlags(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    switch (a) {
      case "--from": flags.from = argv[++i]; break;
      case "--to": flags.to = argv[++i]; break;
      case "--title": flags.title = argv[++i]; break;
      case "--body": flags.body = argv[++i]; break;
      case "--priority": flags.priority = argv[++i]; break;
      case "--slug": flags.slug = argv[++i]; break;
      case "--out": flags.out = argv[++i]; break;
      case "--no-sio": flags.sio = false; break;
      default:
        throw new Error(`unknown flag: ${a} (try: sio-relay help)`);
    }
  }
  return flags;
}

function loadEnvelope(file) {
  if (!file) throw new Error("missing <file> argument");
  const p = path.resolve(process.cwd(), file);
  if (!fs.existsSync(p)) throw new Error(`no such file: ${p}`);
  let raw;
  try {
    raw = fs.readFileSync(p, "utf8");
  } catch (e) {
    throw new Error(`cannot read ${p}: ${e.message}`);
  }
  try {
    return JSON.parse(raw);
  } catch (e) {
    throw new Error(`${p} is not valid JSON: ${e.message}`);
  }
}

function cmdDraft(argv) {
  const flags = parseFlags(argv);
  const envelope = makeDraft(flags);
  const json = JSON.stringify(envelope, null, 2);
  if (flags.out) {
    const outPath = resolveDraftPath(flags.out); // throws on inbox / escape
    fs.mkdirSync(DRAFTS_DIR, { recursive: true });
    fs.writeFileSync(outPath, json + "\n");
    console.log(`draft written: ${outPath}`);
    console.log(`  id: ${envelope.id}`);
    console.log(`  status: ${envelope.status} · acks: ${envelope.acks.length}`);
    console.log(`  (this is a DRAFT in the kit's drafts/ folder — moving it to the real inbox is a human's call)`);
  } else {
    console.log(json);
  }
  return 0;
}

function cmdValidate(argv) {
  const env = loadEnvelope(argv[0]);
  const { ok, checks } = validateEnvelope(env);
  console.log(`SIO RELAY VALIDATE — ${argv[0]}`);
  for (const c of checks) {
    console.log(`  ${c.ok ? "✓" : "✗"} ${c.name}: ${c.detail}`);
  }
  const failed = checks.filter((c) => !c.ok).length;
  console.log(ok ? "PASS — envelope is valid" : `FAIL — ${failed} check(s) failed`);
  return ok ? 0 : 1;
}

function cmdRender(argv) {
  const env = loadEnvelope(argv[0]);
  console.log(renderEnvelope(env));
  return 0;
}

function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  try {
    switch (cmd) {
      case "draft": return cmdDraft(rest);
      case "validate": return cmdValidate(rest);
      case "render": return cmdRender(rest);
      case "help":
      case "--help":
      case "-h":
      case undefined:
        console.log(USAGE);
        return cmd === undefined ? 1 : 0;
      default:
        console.error(`unknown command: ${cmd}\n`);
        console.log(USAGE);
        return 1;
    }
  } catch (e) {
    console.error(`error: ${e.message}`);
    return 1;
  }
}

process.exit(main());
