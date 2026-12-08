// sio-relay-kit · examples/demo.mjs
// A friendly walk through the whole kit: create → validate → render.
// Local only. No network, no deps. Drafts land in sio-relay-kit/drafts/.
//
//   node examples/demo.mjs

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.join(__dirname, "..", "bin", "sio-relay.js");
const DRAFTS = path.join(__dirname, "..", "drafts");

function run(args) {
  return execFileSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
}

function say(title) {
  console.log("");
  console.log("=".repeat(58));
  console.log(title);
  console.log("=".repeat(58));
}

say("STEP 1 — DRAFT: we write a letter (o — it is only potential)");
console.log(run([
  "draft",
  "--from", "teal",
  "--to", "hymn",
  "--title", "Hello from the demo",
  "--body", "This envelope was made by the demo script. It is a draft: nothing has happened yet, so in SIO it is still o — potential.",
  "--priority", "P2",
  "--out", "demo_hello.json",
]));

const draftPath = path.join(DRAFTS, "demo_hello.json");

say("STEP 2 — VALIDATE: we check the letter is written correctly");
console.log(run(["validate", draftPath]));

say("STEP 3 — RENDER: we read it out loud in SIO (o—…—o, still reaching)");
console.log(run(["render", draftPath]));

say("STEP 4 — THE JOURNEY: someone receives it, builds, and ships it");
console.log("(the demo appends acks the way the real bus does — append-only,");
console.log(" real clock timestamps, status moves pending → received → building → shipped)");
const env = JSON.parse(fs.readFileSync(draftPath, "utf8"));
for (const [status, by, note] of [
  ["received", "hymn", "Got the demo letter. Reading it now."],
  ["building", "hymn", "Working on the reply."],
  ["shipped", "hymn", "Done — the demo journey is complete."],
]) {
  const at = new Date().toISOString(); // real clock, never estimated
  env.acks.push({ at, by, status, note });
  env.status = status;
  env.updatedAt = at;
}
const shippedPath = path.join(DRAFTS, "demo_hello_shipped.json");
fs.writeFileSync(shippedPath, JSON.stringify(env, null, 2) + "\n");
console.log(`journey saved: ${shippedPath}`);

say("STEP 5 — VALIDATE the finished journey (lifecycle must still be legal)");
console.log(run(["validate", shippedPath]));

say("STEP 6 — RENDER again: shipped means x — ACTUALIZED. It happened!");
console.log(run(["render", shippedPath]));

say("THE LESSON");
console.log(`o — potential : the letter is written but the work hasn't happened yet
x — actualized: the work really happened and the record proves it
blocked — held: not gone, just waiting on something real

The JSON file is always the real record. The x and o are just
how we read it out loud. That's the whole bridge.`);
