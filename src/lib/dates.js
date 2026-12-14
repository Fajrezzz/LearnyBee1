export function localDateKey(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addLocalDays(dateKey, offset) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + offset);
  return localDateKey(date);
}

export function getStreakState(activityDates = [], today = new Date()) {
  const active = new Set(activityDates);
  const todayKey = localDateKey(today);
  const yesterdayKey = addLocalDays(todayKey, -1);
  const current = active.has(todayKey) || active.has(yesterdayKey);
  let longest = 0;
  let run = 0;
  let previous = null;
  for (const key of [...active].sort()) {
    if (previous && addLocalDays(previous, 1) === key) run += 1;
    else run = 1;
    longest = Math.max(longest, run);
    previous = key;
  }
  let currentCount = 0;
  let cursor = active.has(todayKey) ? todayKey : yesterdayKey;
  while (active.has(cursor)) {
    currentCount += 1;
    cursor = addLocalDays(cursor, -1);
  }
  return { current: current ? currentCount : 0, longest, activeToday: active.has(todayKey), today: todayKey };
}

export function countDaysInCurrentWeek(activityDates = [], today = new Date()) {
  const todayKey = localDateKey(today);
  const [year, month, day] = todayKey.split('-').map(Number);
  const monday = new Date(year, month - 1, day);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const startKey = localDateKey(monday);
  return new Set(activityDates.filter((date) => date >= startKey && date <= todayKey)).size;
}
