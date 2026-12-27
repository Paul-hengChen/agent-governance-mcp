import * as fs from "node:fs";
import * as path from "node:path";

const LIFETIME_MS = 90_000;
const END_POLL_MS = 25;
const EXIT_MESSAGE = "/exit\r";

const [dir, ...extra] = process.argv.slice(2);
const file = (name) => path.join(dir, name);
const publish = (name, value) => {
  fs.writeFileSync(file(`${name}.part`), JSON.stringify(value));
  fs.renameSync(file(`${name}.part`), file(name));
};
const end = (why) => {
  publish("ended.json", { why });
  process.exit(0);
};

let received = "";
process.stdin.setRawMode(true);
process.stdin.on("data", (chunk) => {
  fs.appendFileSync(file("received"), chunk);
  received += chunk.toString("latin1");
  if (fs.existsSync(file("obeys-exit")) && received.endsWith(EXIT_MESSAGE)) end("exit message");
});

if (fs.existsSync(file("prints"))) process.stdout.write(fs.readFileSync(file("prints"), "utf8").replaceAll("\n", "\r\n"));

publish("started.json", {
  columns: process.stdout.columns,
  rows: process.stdout.rows,
  cwd: process.cwd(),
  env: process.env,
  extra,
});

setInterval(() => { if (fs.existsSync(file("end"))) end("end file"); }, END_POLL_MS);
setTimeout(() => end("lifetime"), LIFETIME_MS);
