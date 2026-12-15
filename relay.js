#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 MUDD Recordz Redux LLC
"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const GENESIS = "0".repeat(64);
const DEFAULT_INBOX = path.join(os.homedir(), "Desktop/MUDD-pot/relays/inbox");

const args = process.argv.slice(2);
const cmd = args[0];

function flag(name, fallback = null) {
  const i = args.indexOf(`--${name}`);
  return i !== -1 && args[i + 1] ? args[i + 1] : fallback;
}

function canonicalBody(r) {
  return JSON.stringify({
    index: r.index,
    kind: r.kind,
    offer_id: r.offer_id,
    session_id: r.session_id,
    tags: r.tags,
    text: r.text,
    created_at: r.created_at,
    expires_at: r.expires_at,
    prev_hash: r.prev_hash
  });
}

function computeHash(r) {
  return crypto.createHash("sha256").update(`${r.prev_hash}\n${canonicalBody(r)}`).digest("hex");
}

function loadChain(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

function appendReceipt(file, partial) {
  const chain = loadChain(file);
  const prev_hash = chain.length ? chain[chain.length - 1].hash : GENESIS;
  const entry = { index: chain.length, ...partial, prev_hash };
  entry.hash = computeHash(entry);
  fs.appendFileSync(file, JSON.stringify(entry) + "\n", "utf8");
  return entry;
}

function hasOffer(file, offerId) {
  return loadChain(file).some((r) => r.kind === "OFFER" && r.offer_id === offerId);
}

function hasAck(file, offerId, sessionId) {
  return loadChain(file).some(
    (r) => r.kind === "ACK" && r.offer_id === offerId && r.session_id === sessionId
  );
}

function readInbox(inbox) {
  return fs.readdirSync(inbox)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => {
      const p = path.join(inbox, f);
      try {
        const envelope = JSON.parse(fs.readFileSync(p, "utf8"));
        if (!envelope || typeof envelope.id !== "string" || !envelope.id) {
          return { file: p, error: "missing id" };
        }
        if (typeof envelope.title !== "string") {
          return { file: p, error: "missing title" };
        }
        return { file: p, envelope };
      } catch (e) {
        return { file: p, error: e.message };
      }
    });
}

function processOnce(inbox, file) {
  let added = 0;
  let skipped = 0;
  let errors = 0;

  for (const item of readInbox(inbox)) {
    if (item.error) {
      console.error(`[relay] skip ${item.file}: ${item.error}`);
      errors++;
      continue;
    }

    const env = item.envelope;
    if (hasOffer(file, env.id)) {
      skipped++;
      continue;
    }

    appendReceipt(file, {
      kind: "OFFER",
      offer_id: env.id,
      session_id: "RELAY-BUS",
      tags: ["relay", "bus"],
      text: env.title,
      created_at: env.createdAt || new Date().toISOString(),
      expires_at: null
    });
    added++;
  }

  return { added, skipped, errors };
}

async function watch(inbox, file, intervalMs) {
  console.log(`[relay] watching ${inbox} -> ${file}`);
  const result = processOnce(inbox, file);
  console.log(`[relay] initial: +${result.added} ~${result.skipped} !${result.errors}`);

  setInterval(() => {
    try {
      const r = processOnce(inbox, file);
      if (r.added || r.errors) {
        console.log(`[relay] poll: +${r.added} ~${r.skipped} !${r.errors}`);
      }
    } catch (e) {
      console.error(`[relay] poll error: ${e.message}`);
    }
  }, intervalMs).unref?.();
}

function listen(file, tags, ackSession) {
  const chain = loadChain(file);
  const expired = new Set(
    chain.filter((r) => r.kind === "EXPIRE").map((r) => r.offer_id)
  );
  const want = new Set(tags.map((t) => t.trim()).filter(Boolean));

  const matches = chain.filter((r) => {
    if (r.kind !== "OFFER" || expired.has(r.offer_id)) return false;
    if (want.size === 0) return true;
    return r.tags.some((t) => want.has(t));
  });

  const ackReceipts = [];
  if (ackSession) {
    for (const m of matches) {
      if (hasAck(file, m.offer_id, ackSession)) continue;
      ackReceipts.push(appendReceipt(file, {
        kind: "ACK",
        offer_id: m.offer_id,
        session_id: ackSession,
        tags: m.tags,
        text: `ACK:${m.hash.slice(0, 16)}`,
        created_at: new Date().toISOString(),
        expires_at: m.expires_at
      }));
    }
  }

  console.log(JSON.stringify({
    matched_count: matches.length,
    matches,
    ack_receipts: ackReceipts
  }, null, 2));
}

function verify(file) {
  const chain = loadChain(file);
  let expectedPrev = GENESIS;

  for (let i = 0; i < chain.length; i++) {
    const r = chain[i];
    const actual = computeHash(r);

    if (r.index !== i || r.prev_hash !== expectedPrev || r.hash !== actual) {
      console.error(JSON.stringify({
        valid: false,
        broken_at_index: i,
        expected_prev: expectedPrev
      }));
      process.exit(1);
    }

    expectedPrev = r.hash;
  }

  console.log(JSON.stringify({
    valid: true,
    length: chain.length,
    head_hash: expectedPrev
  }, null, 2));
}

function help() {
  console.log(`Relay bridge for Family Field / telepathy-v0.3.0

Usage:
  node relay.js watch --inbox <dir> [--file <path>] [--interval <ms>]
  node relay.js once  --inbox <dir> [--file <path>]
  node relay.js listen --tags <csv> [--ack <session_id>] [--file <path>]
  node relay.js verify [--file <path>]

Rules:
- Read-only to the relay inbox.
- Mirror id + title only; never read/forward body.
- Dedupe by envelope id.
- Tag match is not proof of receipt; ACK is explicit.`);
}

function main() {
  const inbox = flag("inbox", DEFAULT_INBOX);
  const file = flag("file", "./relay-field.jsonl");
  const intervalMs = Number(flag("interval", "2000"));

  if (!cmd) {
    help();
    process.exit(1);
  }

  if (cmd === "watch") {
    watch(inbox, file, intervalMs);
    return;
  }

  if (cmd === "once") {
    const r = processOnce(inbox, file);
    console.log(JSON.stringify(r, null, 2));
    return;
  }

  if (cmd === "listen") {
    listen(file, (flag("tags", "relay,bus") || "").split(","), flag("ack"));
    return;
  }

  if (cmd === "verify") {
    verify(file);
    return;
  }

  console.error(`Unknown command: ${cmd}`);
  help();
  process.exit(1);
}

main();
