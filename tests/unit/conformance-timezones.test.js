// The conformance files must hold wherever a port's tests run. Expiry dates and "today" are local calendar days, so the
// fixtures use a fixed "now" of 12:00 UTC and inputs that give the same answer in every time zone from UTC-10 to UTC+11
// (London and Bologna included). This rebuilds every case in six time zones and checks nothing moves.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const ZONES = ["Pacific/Honolulu", "America/Los_Angeles", "Europe/London", "Europe/Rome", "Asia/Tokyo", "Pacific/Noumea"];
const script = `import(${JSON.stringify(new URL("../../tools/make-conformance.mjs", import.meta.url).href)}).then(m => process.stdout.write(JSON.stringify(m.buildFixtures())))`;
const dir = new URL("../conformance/", import.meta.url);

for (const tz of ZONES) {
  test(`every conformance case gives the recorded result in ${tz}`, () => {
    const out = execFileSync(process.execPath, ["--input-type=module", "-e", script], { env: { ...process.env, TZ: tz }, maxBuffer: 64 * 1024 * 1024 });
    const fresh = JSON.parse(out);
    for (const [group, list] of Object.entries(fresh)) {
      const onDisk = JSON.parse(fs.readFileSync(new URL(`${group}.json`, dir), "utf8"));
      assert.equal(list.length, onDisk.length, `${group}: case count`);
      list.forEach((c, i) => assert.deepEqual(c.expect, onDisk[i].expect, `${group} / ${c.name} differs in ${tz}`));
    }
  });
}
