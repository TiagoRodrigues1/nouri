import assert from "node:assert/strict";
import { test } from "node:test";
import { nudgeLogTime, parseLogTime } from "../../frontend/src/lib/log-time.js";

void test("palette time accepts compact and colon-separated 24-hour times", () => {
  for (const value of ["815", "0815", "8:15", "08:15"]) assert.equal(parseLogTime(value), "08:15");
  assert.equal(parseLogTime("7"), "07:00");
  assert.equal(parseLogTime("00"), "00:00");
  assert.equal(parseLogTime("2359"), "23:59");
});

void test("a malformed time never rolls into another hour or day", () => {
  for (const value of ["", "8:", "09:6", "24", "24:00", "12:60", "999", "-1", "12120"]) assert.equal(parseLogTime(value), null);
});

void test("time nudges keep the selected day", () => {
  assert.equal(nudgeLogTime("09:55", 15), "10:10");
  assert.equal(nudgeLogTime("00:05", -15), "00:00");
  assert.equal(nudgeLogTime("23:55", 15), "23:59");
});
