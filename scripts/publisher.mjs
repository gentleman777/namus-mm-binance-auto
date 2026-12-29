import fs from "node:fs";
import { spawnSync } from "node:child_process";

const TZ = "Asia/Phnom_Penh";
const QUEUE_PATH = "content/posts.json";
const STATE_PATH = "state.json";
const SCRIPT_PATH = process.env.SQUARE_POST_SCRIPT;
const scheduleCron = process.env.SCHEDULE_CRON || "";

const slots = [
  "10 0","58 0","46 1","34 2","22 3","10 4","58 4","46 5","34 6","22 7",
  "10 8","58 8","46 9","34 10","22 11","10 12","58 12","46 13","34 14","22 15",
  "10 16","58 16","46 17","34 18","22 19","10 20","58 20","46 21","34 22","22 23"
];

function localParts(date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  }).formatToParts(date);
  return Object.fromEntries(parts.filter(p => p.type !== "literal").map(p => [p.type, p.value]));
}

if (!scheduleCron) {
  console.log("Manual run is a safe configuration check only. Scheduled events perform publishing.");
  console.log("Timezone:", TZ, "| Planned posts per day:", slots.length);
  console.log("Queue entries:", JSON.parse(fs.readFileSync(QUEUE_PATH, "utf8")).length);
  process.exit(0);
}

const match = scheduleCron.match(/^(\d+) (\d+) \* \* \*$/);
if (!match) throw new Error("Unrecognized schedule event; refusing to publish.");
const slotKey = `${match[1]} ${match[2]}`;
const slotIndex = slots.indexOf(slotKey);
if (slotIndex < 0) throw new Error("Schedule does not match a configured daily publishing slot.");

const now = new Date();
const local = localParts(now);
const localDate = `${local.year}-${local.month}-${local.day}`;
const queue = JSON.parse(fs.readFileSync(QUEUE_PATH, "utf8"));
if (queue.length < slots.length) throw new Error("The content queue must contain at least 30 posts.");
if (!SCRIPT_PATH || !fs.existsSync(SCRIPT_PATH)) throw new Error("Official Binance Square post script was not found.");

let state = { date: localDate, postedSlots: [] };
if (fs.existsSync(STATE_PATH)) state = JSON.parse(fs.readFileSync(STATE_PATH, "utf8"));
if (state.date !== localDate) state = { date: localDate, postedSlots: [] };

if (state.postedSlots.includes(slotIndex)) {
  console.log(`Slot ${slotIndex + 1}/30 already marked complete for ${localDate}; skipping duplicate.`);
  process.exit(0);
}

const post = queue[slotIndex];
console.log(`Publishing scheduled queue item ${slotIndex + 1}/30 for ${localDate} (${local.hour}:${local.minute} local time).`);
const result = spawnSync(process.execPath, [SCRIPT_PATH, "--text", post.text], {
  env: process.env, encoding: "utf8", maxBuffer: 2 * 1024 * 1024
});
if (result.stdout) process.stdout.write(result.stdout);
if (result.stderr) process.stderr.write(result.stderr);
if (result.error) throw result.error;
if (result.status !== 0) {
  throw new Error(`Binance Square publisher exited with status ${result.status}.`);
}

state.postedSlots.push(slotIndex);
state.postedSlots.sort((a, b) => a - b);
fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2) + "\n");
console.log(`Completed slot ${slotIndex + 1}/30. State saved for duplicate protection.`);
