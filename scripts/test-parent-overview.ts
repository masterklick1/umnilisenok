import { test } from "node:test";
import assert from "node:assert/strict";
import {
  overviewDays,
  summarizeWeek,
  type OverviewActivity,
} from "../src/lib/parent-overview.ts";

const activity = (
  id: string,
  activity_type: string,
  created_at: string,
): OverviewActivity => ({
  id,
  child_id: "child",
  activity_type,
  created_at,
  page_path: "/alphabet",
  details: null,
});

test("seven calendar days include today and ignore page views, old and future events", () => {
  const now = new Date(2026, 11, 4, 14);
  const days = overviewDays(now);
  const rows = [
    activity("1", "answer_correct", new Date(2026, 11, 4, 12).toISOString()),
    activity("2", "answer_wrong", new Date(2026, 11, 3, 12).toISOString()),
    activity("3", "page_view", new Date(2026, 11, 2, 12).toISOString()),
    activity("4", "answer_correct", new Date(2026, 10, 27, 12).toISOString()),
    activity("5", "answer_correct", new Date(2026, 11, 4, 15).toISOString()),
    activity("6", "start_learning", days[0].toISOString()),
  ];
  const result = summarizeWeek(rows, now);
  assert.equal(result.correct, 1);
  assert.equal(result.activeDays, 3);
  assert.deepEqual(
    result.recent.map((row) => row.id),
    ["1", "2", "6"],
  );
  assert.equal(result.lastWrong?.id, "2");
  assert.deepEqual(result.dayCounts, [1, 0, 0, 0, 0, 1, 1]);
});

test("no saved learning produces an honest empty summary", () => {
  const result = summarizeWeek([], new Date(2026, 11, 4, 14));
  assert.equal(result.activeDays, 0);
  assert.equal(result.correct, 0);
  assert.equal(result.lastWrong, undefined);
  assert.equal(result.recent.length, 0);
});

test("calendar days cross month boundaries and daylight saving changes", () => {
  const days = overviewDays(new Date(2026, 10, 3, 12));
  assert.equal(days.length, 7);
  assert.deepEqual(
    days.map((day) => day.getDate()),
    [28, 29, 30, 31, 1, 2, 3],
  );
  assert.ok(days.every((day) => day.getHours() === 0));
});
