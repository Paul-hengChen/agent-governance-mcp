import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import {
  loadConductor, makeEnv, makeDeps, cleanup, cli, dump, readState, sendWaveDone,
  OUT, makeThreeWaveEnv, HANDOVER, conductorFields, writeLaunchRecords,
} from "./fixtures/e466/harness.mjs";

after(cleanup);

const fields = (env) => conductorFields(readState(env));
const FIELD_KEYS = ["conductorWindowId", "previousConductorWindowId", "conductorReminderDue"];

test("S6: over a three-wave run started by a human-opened conductor, with the wave-2 integrator replaced by close then open --manifest --wave 2, open / close / check / wake keep the three fields, the integrator opened inside wave-done keeps them as its S2/S3 step left them, the second conductor reminds at wave 1, the third closes the second's window at wave 2", async () => {
  const C = await loadConductor();
  const env = makeThreeWaveEnv();
  const answers = { pr: "MERGED", handoff: 0 };

  const h0 = makeDeps();
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", "1"], h0), 0, dump(h0));
  const driver = h0.driver;
  assert.deepEqual(fields(env), { conductorWindowId: null, previousConductorWindowId: null, conductorReminderDue: false }, "open: no field set on a fresh run");

  writeLaunchRecords(env, { t1: 1 });
  sendWaveDone(env, { wave: 1, pr: 11 });
  const w1 = makeDeps({ driver, answers });
  assert.equal(await cli(C, env, ["wave-done"], w1), 0, dump(w1));
  const c2 = driver.opens.at(-1).id;
  assert.ok(w1.out.includes(HANDOVER.opened(c2)), dump(w1));
  assert.deepEqual(fields(env), { conductorWindowId: c2, previousConductorWindowId: null, conductorReminderDue: true });

  const s2 = makeDeps({ driver, answers });
  assert.equal(await cli(C, env, ["wave-done"], s2), 0, dump(s2));
  assert.equal(s2.out.filter((l) => l === HANDOVER.reminder).length, 1, `the second conductor reminds once\n${dump(s2)}`);
  const i2 = driver.opens.at(-1).id;
  assert.ok(s2.out.includes(OUT.opened(2, i2)), dump(s2));
  const afterS3 = { conductorWindowId: c2, previousConductorWindowId: null, conductorReminderDue: false };
  assert.deepEqual(fields(env), afterS3, "the integrator opened inside wave-done keeps the fields as S3 left them");

  const hk = makeDeps({ driver });
  assert.equal(await cli(C, env, ["check"], hk), 0, dump(hk));
  assert.deepEqual(fields(env), afterS3, "check keeps the fields");
  const hw = makeDeps({ driver });
  assert.equal(await cli(C, env, ["wake"], hw), 0, dump(hw));
  assert.deepEqual(fields(env), afterS3, "wake keeps the fields");
  const hc = makeDeps({ driver });
  assert.equal(await cli(C, env, ["close"], hc), 0, dump(hc));
  assert.deepEqual(fields(env), afterS3, "close keeps the fields");
  const ho = makeDeps({ driver });
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", "2"], ho), 0, dump(ho));
  const i2b = driver.opens.at(-1).id;
  assert.notEqual(i2b, i2, "a new wave-2 integrator");
  assert.deepEqual(fields(env), afterS3, "open keeps the fields");
  const hs = makeDeps({ driver });
  assert.equal(await cli(C, env, ["state"], hs), 0, dump(hs));
  assert.deepEqual(fields(env), afterS3, "state keeps the fields");

  writeLaunchRecords(env, { t2: 2 });
  sendWaveDone(env, { wave: 2, pr: 12 });
  const w2 = makeDeps({ driver, answers });
  assert.equal(await cli(C, env, ["wave-done"], w2), 0, dump(w2));
  const c3 = driver.opens.at(-1).id;
  assert.ok(w2.out.includes(HANDOVER.opened(c3)), dump(w2));
  assert.deepEqual(fields(env), { conductorWindowId: c3, previousConductorWindowId: c2, conductorReminderDue: false });

  const s3 = makeDeps({ driver, answers });
  assert.equal(await cli(C, env, ["wave-done"], s3), 0, dump(s3));
  assert.ok(s3.out.includes(HANDOVER.prevClosed(c2)), dump(s3));
  assert.equal(driver.win(c2).exists, false, "the second conductor's window is gone");
  assert.ok(!s3.out.includes(HANDOVER.reminder), "no reminder at wave 2");
  const i3 = driver.opens.at(-1).id;
  assert.ok(s3.out.includes(OUT.opened(3, i3)), dump(s3));
  const afterS2 = { conductorWindowId: c3, previousConductorWindowId: null, conductorReminderDue: false };
  assert.deepEqual(fields(env), afterS2, "the integrator opened inside wave-done keeps the fields as S2 left them");

  writeLaunchRecords(env, { t3: 3 });
  sendWaveDone(env, { wave: 3, pr: 13 });
  const w3 = makeDeps({ driver, answers });
  const opensBefore = driver.opens.length;
  assert.equal(await cli(C, env, ["wave-done"], w3), 0, dump(w3));
  assert.equal(driver.opens.length, opensBefore, "no conductor window after the last wave");
  assert.equal(w3.out.at(-1), OUT.allDone(env.manifestKey));
  assert.equal(readState(env).step, "done");
  assert.deepEqual(fields(env), afterS2, "the done write keeps the fields");
  assert.equal(driver.win(c3).exists, true, "the last conductor's window stays open");
});

test("S7: a state file with none of the three fields loads for every command as before; wave-done reads both ids as null and conductorReminderDue as false", async () => {
  const C = await loadConductor();

  const asOldFile = (env) => {
    const st = readState(env);
    for (const k of FIELD_KEYS) delete st[k];
    fs.writeFileSync(env.statePath, `${JSON.stringify(st, null, 2)}\n`);
    return st;
  };

  const env = makeEnv();
  const h0 = makeDeps();
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", "1"], h0), 0, dump(h0));
  const driver = h0.driver;
  const id1 = driver.opens.at(-1).id;

  let old = asOldFile(env);
  const hs = makeDeps({ driver });
  assert.equal(await cli(C, env, ["state"], hs), 0, dump(hs));
  assert.deepEqual(hs.out, [OUT.stateLine({ manifest: old.manifest, record: "—", wave: 1, window: id1, step: "integrator-open", mailbox: env.mailbox })], "the state line is unchanged");
  assert.deepEqual(hs.err, []);
  asOldFile(env);
  const hk = makeDeps({ driver });
  assert.equal(await cli(C, env, ["check"], hk), 0, dump(hk));
  assert.deepEqual(hk.out, [OUT.ok(1, id1)]);
  asOldFile(env);
  const hw = makeDeps({ driver });
  assert.equal(await cli(C, env, ["wake"], hw), 0, dump(hw));
  assert.deepEqual(hw.out, [OUT.woken(id1)]);

  asOldFile(env);
  writeLaunchRecords(env, { t1: 1 });
  sendWaveDone(env, { wave: 1, pr: 42 });
  const hd = makeDeps({ driver, answers: { pr: "MERGED", handoff: 0 } });
  assert.equal(await cli(C, env, ["wave-done"], hd), 0, dump(hd));
  const cid = driver.opens.at(-1).id;
  assert.ok(hd.out.includes(HANDOVER.opened(cid)), dump(hd));
  assert.deepEqual(fields(env), { conductorWindowId: cid, previousConductorWindowId: null, conductorReminderDue: true }, "both ids read as null");

  old = asOldFile(env);
  assert.equal(old.step, "wave-closed");
  const closesBefore = driver.closes.length;
  const hr = makeDeps({ driver, answers: { pr: "MERGED", handoff: 0 } });
  assert.equal(await cli(C, env, ["wave-done"], hr), 0, dump(hr));
  assert.ok(![...hr.out, ...hr.err].some((l) => l === HANDOVER.reminder || l.includes(" conductor — window ")), `no reminder, no conductor close\n${dump(hr)}`);
  assert.equal(driver.closes.length, closesBefore);
  assert.equal(driver.win(cid).writes.length, 4, "nothing sent to the conductor window");
  const id2 = driver.opens.at(-1).id;
  assert.ok(hr.out.includes(OUT.opened(2, id2)), dump(hr));

  asOldFile(env);
  const hc = makeDeps({ driver });
  assert.equal(await cli(C, env, ["close"], hc), 0, dump(hc));
  asOldFile(env);
  const ho = makeDeps({ driver });
  assert.equal(await cli(C, env, ["open", "--manifest", env.manifest, "--wave", "2"], ho), 0, dump(ho));
  asOldFile(env);
  writeLaunchRecords(env, { t2: 2 });
  sendWaveDone(env, { wave: 2, pr: 43 });
  const hl = makeDeps({ driver, answers: { pr: "MERGED", handoff: 0 } });
  const opensBefore = driver.opens.length;
  assert.equal(await cli(C, env, ["wave-done"], hl), 0, dump(hl));
  assert.equal(driver.opens.length, opensBefore, "the last wave opens nothing");
  assert.equal(hl.out.at(-1), OUT.allDone(env.manifestKey));
  assert.equal(readState(env).version, 1, "the state version stays 1");
});
