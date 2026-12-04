export const LEARNING_EVENTS = [
  "answer_correct",
  "answer_wrong",
  "start_learning",
  "toys_lesson_completed",
];
export interface OverviewActivity {
  id: string;
  child_id: string;
  activity_type: string;
  page_path: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}

/** Calendar days in the parent's local timezone, including today. */
export function overviewDays(now = new Date()) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now);
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    return date;
  });
}

export function summarizeWeek(
  activities: OverviewActivity[],
  now = new Date(),
) {
  const days = overviewDays(now);
  const valid = activities.filter((activity) => {
    const time = new Date(activity.created_at).getTime();
    return (
      LEARNING_EVENTS.includes(activity.activity_type) &&
      time >= days[0].getTime() &&
      time <= now.getTime()
    );
  });
  const dayCounts = days.map((day, index) => {
    const end = index < 6 ? days[index + 1].getTime() : now.getTime() + 1;
    return valid.filter((activity) => {
      const time = new Date(activity.created_at).getTime();
      return time >= day.getTime() && time < end;
    }).length;
  });
  return {
    days,
    dayCounts,
    activeDays: dayCounts.filter(Boolean).length,
    correct: valid.filter(
      (activity) => activity.activity_type === "answer_correct",
    ).length,
    // No claim of completed lessons or time spent from clicks/page views.
    recent: [...valid]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 4),
    lastWrong: [...valid]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .find((a) => a.activity_type === "answer_wrong"),
  };
}
