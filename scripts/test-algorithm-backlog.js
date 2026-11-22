const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

/**
 * Load core/js/constants.js, core/js/algorithm.js, and core/js/backlog.js
 * in the current JS realm (mirroring browser global script loading so
 * prototypes match assert.deepStrictEqual).
 */
function loadModules() {
  global.window = global;

  const files = [
    '../core/js/constants.js',
    '../core/js/algorithm.js',
    '../core/js/backlog.js'
  ];

  for (const relPath of files) {
    const absPath = path.resolve(__dirname, relPath);
    const code = fs.readFileSync(absPath, 'utf8');
    vm.runInThisContext(code, { filename: absPath });
  }

  return {
    DateUtils: global.DateUtils,
    Algorithm: vm.runInThisContext('Algorithm'),
    Backlog: global.Backlog,
    PRIORITY: global.PRIORITY,
    TIME_OF_DAY: global.TIME_OF_DAY,
    UNIT_TYPES: global.UNIT_TYPES,
    STATIONS: global.STATIONS,
    REVIEW_OFFSETS: global.REVIEW_OFFSETS,
    ITEM_STATUS: global.ITEM_STATUS,
    BACKLOG_DAILY_CAPACITY: global.BACKLOG_DAILY_CAPACITY,
    BACKLOG_STATION_PRIORITY: global.BACKLOG_STATION_PRIORITY
  };
}

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  PASS: ${name}`);
  } catch (err) {
    failed++;
    console.error(`  FAIL: ${name}`);
    console.error(`        ${err.stack || err.message}`);
  }
}

const {
  DateUtils,
  Algorithm,
  Backlog,
  PRIORITY,
  TIME_OF_DAY,
  UNIT_TYPES,
  STATIONS,
  REVIEW_OFFSETS,
  ITEM_STATUS,
  BACKLOG_DAILY_CAPACITY,
  BACKLOG_STATION_PRIORITY
} = loadModules();

// ============================================================================
// 1. DateUtils Tests
// ============================================================================
console.log('\n[DateUtils]');

test('normalizeDate handles Date objects by zeroing local time', () => {
  const input = new Date(2026, 2, 8, 15, 45, 30, 500);
  const normalized = DateUtils.normalizeDate(input);
  assert.strictEqual(normalized.getFullYear(), 2026);
  assert.strictEqual(normalized.getMonth(), 2);
  assert.strictEqual(normalized.getDate(), 8);
  assert.strictEqual(normalized.getHours(), 0);
  assert.strictEqual(normalized.getMinutes(), 0);
  assert.strictEqual(normalized.getSeconds(), 0);
  assert.strictEqual(normalized.getMilliseconds(), 0);
  // Does not mutate original Date
  assert.strictEqual(input.getHours(), 15);
});

test('normalizeDate parses YYYY-MM-DD as local midnight without timezone shift', () => {
  const normalized = DateUtils.normalizeDate('2026-03-08');
  assert.strictEqual(normalized.getFullYear(), 2026);
  assert.strictEqual(normalized.getMonth(), 2); // March (0-indexed)
  assert.strictEqual(normalized.getDate(), 8);
  assert.strictEqual(normalized.getHours(), 0);
  assert.strictEqual(normalized.getMinutes(), 0);
  assert.strictEqual(normalized.getSeconds(), 0);
  assert.strictEqual(normalized.getMilliseconds(), 0);
  assert.strictEqual(DateUtils.getLocalDateString(normalized), '2026-03-08');
});

test('normalizeDate preserves ISO timestamp behavior (converts to local day midnight)', () => {
  const iso = '2026-06-15T12:00:00.000Z';
  const expectedLocal = new Date(iso);
  expectedLocal.setHours(0, 0, 0, 0);
  const normalized = DateUtils.normalizeDate(iso);
  assert.strictEqual(normalized.getTime(), expectedLocal.getTime());
});

test('getLocalDateString formats Date objects and YYYY-MM-DD strings with zero padding', () => {
  assert.strictEqual(DateUtils.getLocalDateString(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  assert.strictEqual(DateUtils.getLocalDateString('2026-03-08'), '2026-03-08');
  assert.strictEqual(DateUtils.getLocalDateString(new Date(2025, 11, 31, 0, 0)), '2025-12-31');
});

test('isSameLocalDay compares local calendar days accurately', () => {
  const morning = new Date(2026, 4, 10, 6, 0, 0);
  const night = new Date(2026, 4, 10, 23, 59, 59);
  const nextDay = new Date(2026, 4, 11, 0, 0, 1);
  assert.strictEqual(DateUtils.isSameLocalDay(morning, night), true);
  assert.strictEqual(DateUtils.isSameLocalDay(morning, '2026-05-10'), true);
  assert.strictEqual(DateUtils.isSameLocalDay(morning, nextDay), false);
});

test('daysDifference handles same day, positive, and negative differences', () => {
  assert.strictEqual(DateUtils.daysDifference('2026-03-10', '2026-03-10'), 0);
  assert.strictEqual(DateUtils.daysDifference('2026-03-15', '2026-03-10'), 5);
  assert.strictEqual(DateUtils.daysDifference('2026-03-10', '2026-03-15'), -5);
  assert.strictEqual(
    DateUtils.daysDifference(new Date(2026, 2, 15, 23, 0), new Date(2026, 2, 10, 1, 0)),
    5
  );
});

test('daysDifference handles leap years and year boundaries', () => {
  // 2024 is a leap year
  assert.strictEqual(DateUtils.daysDifference('2024-02-29', '2024-02-28'), 1);
  assert.strictEqual(DateUtils.daysDifference('2024-03-01', '2024-02-28'), 2);
  // 2026 is not a leap year
  assert.strictEqual(DateUtils.daysDifference('2026-03-01', '2026-02-28'), 1);
  // Year boundary
  assert.strictEqual(DateUtils.daysDifference('2026-01-01', '2025-12-31'), 1);
  assert.strictEqual(DateUtils.daysDifference('2025-12-31', '2026-01-01'), -1);
});

test('daysDifference handles DST spring-forward and fall-back transitions', () => {
  // US DST 2026: Spring forward on 2026-03-08 (23h day), Fall back on 2026-11-01 (25h day)
  assert.strictEqual(DateUtils.daysDifference('2026-03-09', '2026-03-08'), 1);
  assert.strictEqual(DateUtils.daysDifference('2026-03-12', '2026-03-08'), 4);
  assert.strictEqual(DateUtils.daysDifference('2026-03-08', '2026-03-09'), -1);
  assert.strictEqual(DateUtils.daysDifference('2026-11-02', '2026-11-01'), 1);
  assert.strictEqual(DateUtils.daysDifference('2026-11-05', '2026-11-01'), 4);
  assert.strictEqual(DateUtils.daysDifference('2026-11-01', '2026-11-02'), -1);
});

// Explicitly verify DST & negative UTC offset in TZ=America/New_York via child process
if (!process.env.MQ_TZ_SUBTEST) {
  test('DST spring-forward/fall-back and YYYY-MM-DD parsing pass in TZ=America/New_York', () => {
    const out = execFileSync(process.execPath, [__filename], {
      env: { ...process.env, TZ: 'America/New_York', MQ_TZ_SUBTEST: '1' },
      encoding: 'utf8'
    });
    assert.ok(out.includes('ALL TESTS PASSED'), 'Subtest in America/New_York should pass');
  });
}

// ============================================================================
// 2. Algorithm Tests
// ============================================================================
console.log('\n[Algorithm]');

test('7-station review schedule math matches offsets [0, 0, 1, 4, 11, 25, 55]', () => {
  assert.deepStrictEqual(REVIEW_OFFSETS, [0, 0, 1, 4, 11, 25, 55]);

  const memDate = '2026-03-01';
  const reviewDates = Algorithm.calculateReviewDates(memDate);
  assert.strictEqual(reviewDates.length, 7);

  const expected = [
    { station: 1, date: '2026-03-01', timeOfDay: TIME_OF_DAY.MORNING },
    { station: 2, date: '2026-03-01', timeOfDay: TIME_OF_DAY.EVENING },
    { station: 3, date: '2026-03-02', timeOfDay: TIME_OF_DAY.ANY },
    { station: 4, date: '2026-03-05', timeOfDay: TIME_OF_DAY.ANY },
    { station: 5, date: '2026-03-12', timeOfDay: TIME_OF_DAY.ANY },
    { station: 6, date: '2026-03-26', timeOfDay: TIME_OF_DAY.ANY },
    { station: 7, date: '2026-04-25', timeOfDay: TIME_OF_DAY.ANY }
  ];
  assert.deepStrictEqual(reviewDates, expected);

  // Verify getReviewDateForStation
  expected.forEach(exp => {
    assert.strictEqual(Algorithm.getReviewDateForStation(memDate, exp.station), exp.date);
  });
  assert.strictEqual(Algorithm.getReviewDateForStation(memDate, 0), null);
  assert.strictEqual(Algorithm.getReviewDateForStation(memDate, 8), null);
});

test('memorized item appears on exact station days and NOT on non-station days', () => {
  const item = {
    id: 'item-page-1-2026-03-01',
    content_reference: 'Page 1',
    date_memorized: '2026-03-01',
    status: ITEM_STATUS.ACTIVE,
    reviews_completed: [],
    reviews_missed: []
  };
  const config = { start_date: '2026-03-01', unit_type: 'page', total_units: 30 };

  const stationByOffset = {
    0: [1, 2],
    1: [3],
    4: [4],
    11: [5],
    25: [6],
    55: [7]
  };

  for (let offset = -2; offset <= 60; offset++) {
    const d = DateUtils.normalizeDate('2026-03-01');
    d.setDate(d.getDate() + offset);
    const dateStr = DateUtils.getLocalDateString(d);

    const due = Algorithm.getReviewsDueOnDate(item, dateStr);
    const expectedStations = stationByOffset[offset] || [];
    assert.deepStrictEqual(
      due.map(r => r.station),
      expectedStations,
      `Offset ${offset} (${dateStr}) should have stations [${expectedStations}]`
    );

    const schedule = Algorithm.getDailySchedule(dateStr, [item], config, null, true);
    if (offset === 0) {
      assert.strictEqual(schedule.new_memorization.length, 2);
      assert.strictEqual(schedule.yesterday_review.length, 0);
      assert.strictEqual(schedule.spaced_review.length, 0);
    } else if (offset === 1) {
      assert.strictEqual(schedule.yesterday_review.length, 1);
      assert.strictEqual(schedule.yesterday_review[0].dueStation, STATIONS.STATION_3);
      assert.strictEqual(schedule.spaced_review.length, 0);
    } else if ([4, 11, 25, 55].includes(offset)) {
      assert.strictEqual(schedule.yesterday_review.length, 0);
      assert.strictEqual(schedule.spaced_review.length, 1);
      assert.strictEqual(schedule.spaced_review[0].dueStation, expectedStations[0]);
    } else {
      assert.strictEqual(schedule.yesterday_review.length, 0);
      assert.strictEqual(schedule.spaced_review.length, 0);
    }
  }
});

test('new memorization tasks: today morning+evening split vs selected/other date and bounds', () => {
  Algorithm.clearScheduleCache();
  const todayStr = DateUtils.getLocalDateString(new Date());
  const config = { start_date: todayStr, unit_type: 'page', total_units: 3 };

  // Today (real-time, isSelectedDate = false) -> morning + evening split
  const todaySchedule = Algorithm.getDailySchedule(todayStr, [], config, null, false);
  assert.strictEqual(todaySchedule.new_memorization.length, 2);
  assert.strictEqual(todaySchedule.new_memorization[0].timeOfDay, TIME_OF_DAY.MORNING);
  assert.strictEqual(todaySchedule.new_memorization[0].dueStation, STATIONS.STATION_1);
  assert.strictEqual(todaySchedule.new_memorization[1].timeOfDay, TIME_OF_DAY.EVENING);
  assert.strictEqual(todaySchedule.new_memorization[1].dueStation, STATIONS.STATION_2);

  // Today as selected date (isSelectedDate = true) -> single combined new task
  const selectedToday = Algorithm.getDailySchedule(todayStr, [], config, null, true);
  assert.strictEqual(selectedToday.new_memorization.length, 1);
  assert.strictEqual(selectedToday.new_memorization[0].content_reference, 'Page 1');

  // Non-today date within bounds (day 2 -> Page 3) -> single combined new task
  const day2 = DateUtils.normalizeDate(todayStr);
  day2.setDate(day2.getDate() + 2);
  const day2Str = DateUtils.getLocalDateString(day2);
  const day2Schedule = Algorithm.getDailySchedule(day2Str, [], config, null, false);
  assert.strictEqual(day2Schedule.new_memorization.length, 1);
  assert.strictEqual(day2Schedule.new_memorization[0].content_reference, 'Page 3');

  // Before start_date (daysSinceStart < 0) -> no new tasks
  const beforeStart = DateUtils.normalizeDate(todayStr);
  beforeStart.setDate(beforeStart.getDate() - 1);
  const beforeSchedule = Algorithm.getDailySchedule(
    DateUtils.getLocalDateString(beforeStart), [], config, null, false
  );
  assert.strictEqual(beforeSchedule.new_memorization.length, 0);

  // Past total_units (daysSinceStart >= total_units) -> no new tasks
  const afterEnd = DateUtils.normalizeDate(todayStr);
  afterEnd.setDate(afterEnd.getDate() + 3);
  const afterSchedule = Algorithm.getDailySchedule(
    DateUtils.getLocalDateString(afterEnd), [], config, null, false
  );
  assert.strictEqual(afterSchedule.new_memorization.length, 0);
});

test('archived items are excluded from schedules and progress stats; completed vs uncompleted counted', () => {
  Algorithm.clearScheduleCache();
  const today = DateUtils.normalizeDate(new Date());
  const d = (delta) => {
    const dt = new Date(today);
    dt.setDate(dt.getDate() + delta);
    return DateUtils.getLocalDateString(dt);
  };

  const startDate = d(-4); // 4 days ago -> stations 1,2 (d-4), 3 (d-3), 4 (today)
  const config = { start_date: startDate, unit_type: 'page', total_units: 10 };

  const activeItem = {
    id: `item-page-1-${startDate}`,
    content_reference: 'Page 1',
    date_memorized: startDate,
    status: ITEM_STATUS.ACTIVE,
    reviews_completed: [`1-${startDate}`, `2-${startDate}`, `3-${d(-3)}`], // 3 of 4 due by today
    reviews_missed: []
  };
  const archivedYesterday = {
    id: `item-page-4-${d(-1)}`,
    content_reference: 'Page 4',
    date_memorized: d(-1),
    status: ITEM_STATUS.ARCHIVED,
    reviews_completed: [],
    reviews_missed: []
  };
  const archivedSpaced = {
    id: `item-page-archived-${startDate}`,
    content_reference: 'Page 99',
    date_memorized: startDate,
    status: ITEM_STATUS.ARCHIVED,
    reviews_completed: [],
    reviews_missed: []
  };

  const todaySchedule = Algorithm.getDailySchedule(
    d(0), [activeItem, archivedYesterday, archivedSpaced], config, null, true
  );
  // Archived items must not appear in yesterday_review or spaced_review
  assert.strictEqual(todaySchedule.yesterday_review.length, 0);
  assert.strictEqual(todaySchedule.spaced_review.length, 1);
  assert.strictEqual(todaySchedule.spaced_review[0].id, activeItem.id);

  // Progress stats: activeItem has 4 reviews due by today, 3 completed -> 75%
  const stats = Algorithm.getProgressStats([activeItem, archivedYesterday], config);
  assert.strictEqual(stats.totalItems, 5); // days -4, -3, -2, -1, 0
  assert.strictEqual(stats.totalReviews, 4); // only activeItem exists (archivedYesterday ignored)
  assert.strictEqual(stats.completedReviews, 3);
  assert.strictEqual(stats.completionRate, 75);
});

test('priority ordering: New -> Yesterday -> Spaced -> Catch-up', () => {
  assert.strictEqual(PRIORITY.NEW, 1);
  assert.strictEqual(PRIORITY.YESTERDAY, 2);
  assert.strictEqual(PRIORITY.SPACED, 3);
  assert.strictEqual(PRIORITY.CATCHUP, 4);
  assert.ok(PRIORITY.NEW < PRIORITY.YESTERDAY);
  assert.ok(PRIORITY.YESTERDAY < PRIORITY.SPACED);
  assert.ok(PRIORITY.SPACED < PRIORITY.CATCHUP);

  const config = { start_date: '2026-04-01', unit_type: 'page', total_units: 30 };
  const targetDate = '2026-04-10';
  const items = [
    // Overdue station 3 (memorized Apr 1 -> due Apr 2, overdue on Apr 10)
    {
      id: 'item-page-1-2026-04-01',
      content_reference: 'Page 1',
      date_memorized: '2026-04-01',
      status: ITEM_STATUS.ACTIVE,
      reviews_completed: ['1-2026-04-01', '2-2026-04-01'],
      reviews_missed: []
    },
    // Spaced review station 4 due on Apr 10 (memorized Apr 6 -> +4 = Apr 10)
    {
      id: 'item-page-6-2026-04-06',
      content_reference: 'Page 6',
      date_memorized: '2026-04-06',
      status: ITEM_STATUS.ACTIVE,
      reviews_completed: ['1-2026-04-06', '2-2026-04-06', '3-2026-04-07'],
      reviews_missed: []
    },
    // Yesterday review station 3 due on Apr 10 (memorized Apr 9 -> +1 = Apr 10)
    {
      id: 'item-page-9-2026-04-09',
      content_reference: 'Page 9',
      date_memorized: '2026-04-09',
      status: ITEM_STATUS.ACTIVE,
      reviews_completed: ['1-2026-04-09', '2-2026-04-09'],
      reviews_missed: []
    }
  ];

  const schedule = Algorithm.getDailySchedule(targetDate, items, config, null, true);
  const overdue = Backlog.detectOverdueReviews(items, targetDate);
  const queue = Backlog.buildQueue(overdue, targetDate, 3, 5);
  const catchup = Backlog.getTasksForDate(queue, targetDate, items);

  assert.strictEqual(schedule.new_memorization.length, 1);
  assert.strictEqual(schedule.new_memorization[0].content_reference, 'Page 10');
  assert.strictEqual(schedule.yesterday_review.length, 1);
  assert.strictEqual(schedule.yesterday_review[0].id, 'item-page-9-2026-04-09');
  assert.strictEqual(schedule.spaced_review.length, 1);
  assert.strictEqual(schedule.spaced_review[0].id, 'item-page-6-2026-04-06');
  assert.ok(catchup.length >= 1);
  assert.strictEqual(catchup[0].item.id, 'item-page-1-2026-04-01');
  assert.strictEqual(catchup[0].isCatchup, true);
});

test('calculateActualUnitNumber and formatContentReference across unit types and start_page', () => {
  // Standard page
  assert.strictEqual(Algorithm.calculateActualUnitNumber('page', 1, { start_page: 1, unit_size: 1 }), 1);
  assert.strictEqual(Algorithm.calculateActualUnitNumber('page', 5, { start_page: 1, unit_size: 1 }), 5);
  assert.strictEqual(Algorithm.formatContentReference('page', 5), 'Page 5');

  // Fractional page (unit_size: 0.5)
  const halfCfg = { start_page: 1, unit_size: 0.5 };
  assert.strictEqual(Algorithm.calculateActualUnitNumber('page', 1, halfCfg), 1);
  assert.strictEqual(Algorithm.calculateActualUnitNumber('page', 2, halfCfg), 1.5);
  assert.strictEqual(Algorithm.calculateActualUnitNumber('page', 3, halfCfg), 2);
  assert.strictEqual(Algorithm.formatContentReference('page', 1.5), 'Page 1½');
  assert.strictEqual(Algorithm.formatContentReference('page', 2.25), 'Page 2¼');
  assert.strictEqual(Algorithm.formatContentReference('page', 2.75), 'Page 2¾');

  // Multi-page (unit_size: 2)
  const doubleCfg = { start_page: 1, unit_size: 2 };
  assert.strictEqual(Algorithm.calculateActualUnitNumber('page', 1, doubleCfg), 1);
  assert.strictEqual(Algorithm.calculateActualUnitNumber('page', 2, doubleCfg), 3);
  assert.strictEqual(Algorithm.calculateActualUnitNumber('page', 3, doubleCfg), 5);

  // start_page > 1
  const offsetCfg = { start_page: 21, unit_size: 1 };
  assert.strictEqual(Algorithm.calculateActualUnitNumber('page', 1, offsetCfg), 21);
  assert.strictEqual(Algorithm.calculateActualUnitNumber('page', 3, offsetCfg), 23);
  const offsetHalfCfg = { start_page: 10, unit_size: 0.5 };
  assert.strictEqual(Algorithm.calculateActualUnitNumber('page', 2, offsetHalfCfg), 10.5);
  assert.strictEqual(Algorithm.formatContentReference('page', 10.5), 'Page 10½');

  // Other unit types
  assert.strictEqual(Algorithm.calculateActualUnitNumber(UNIT_TYPES.AYAH, 7, offsetCfg), 7);
  assert.strictEqual(Algorithm.formatContentReference(UNIT_TYPES.AYAH, 7), 'Ayah 7');
  assert.strictEqual(Algorithm.formatContentReference(UNIT_TYPES.RUBU_AL_HIZB, 3), 'Quarter 3');
  assert.strictEqual(Algorithm.formatContentReference(UNIT_TYPES.HIZB, 2), 'Hizb 2');
  assert.strictEqual(Algorithm.formatContentReference(UNIT_TYPES.JUZ, 30), 'Juz 30');
});

test('schedule cache invalidates when mutating reviews_completed, reviews_missed, or status', () => {
  Algorithm.clearScheduleCache();

  // Pick a non-today date so getDailySchedule uses _scheduleCache (isSelectedDate = false)
  const baseDate = '2025-05-01';
  const targetDate = '2025-05-02'; // Day 1 -> Station 3 (yesterday_review)
  const config = { start_date: baseDate, unit_type: 'page', total_units: 30 };

  const items = [
    {
      id: 'item-page-1-2025-05-01',
      content_reference: 'Page 1',
      date_memorized: baseDate,
      status: ITEM_STATUS.ACTIVE,
      reviews_completed: [],
      reviews_missed: []
    }
  ];

  // 1. Initial call populates cache
  const s1 = Algorithm.getDailySchedule(targetDate, items, config, null, false);
  assert.strictEqual(s1.yesterday_review.length, 1);
  assert.deepStrictEqual(s1.yesterday_review[0].reviews_completed, []);
  assert.strictEqual(Algorithm._scheduleCache.size, 1);

  // 2. Mutate reviews_completed WITHOUT calling clearScheduleCache()
  items[0].reviews_completed.push('3-2025-05-02');
  const s2 = Algorithm.getDailySchedule(targetDate, items, config, null, false);
  assert.strictEqual(s2.yesterday_review.length, 1);
  assert.deepStrictEqual(s2.yesterday_review[0].reviews_completed, ['3-2025-05-02']);

  // 3. Mutate reviews_missed WITHOUT calling clearScheduleCache()
  items[0].reviews_missed.push('3-2025-05-02');
  const s3 = Algorithm.getDailySchedule(targetDate, items, config, null, false);
  assert.deepStrictEqual(s3.yesterday_review[0].reviews_missed, ['3-2025-05-02']);

  // 4. Mutate status to archived WITHOUT calling clearScheduleCache()
  items[0].status = ITEM_STATUS.ARCHIVED;
  const s4 = Algorithm.getDailySchedule(targetDate, items, config, null, false);
  assert.strictEqual(s4.yesterday_review.length, 0);
});

// ============================================================================
// 3. Backlog Tests
// ============================================================================
console.log('\n[Backlog]');

test('detectOverdueReviews ignores stations 1&2, due-today, completed, and archived; computes exact days_overdue', () => {
  const todayStr = '2026-06-15';
  const items = [
    // Memorized today (daysPassed=0): stations 1&2 ignored
    {
      id: 'mem-today',
      date_memorized: '2026-06-15',
      status: ITEM_STATUS.ACTIVE,
      reviews_completed: []
    },
    // Memorized yesterday (daysPassed=1): station 3 due TODAY (daysPassed === offset 1), NOT overdue
    {
      id: 'due-today-s3',
      date_memorized: '2026-06-14',
      status: ITEM_STATUS.ACTIVE,
      reviews_completed: []
    },
    // Memorized 5 days ago (2026-06-10, daysPassed=5):
    // Station 3 (offset 1, due 2026-06-11) -> completed -> ignored
    // Station 4 (offset 4, due 2026-06-14) -> NOT completed -> overdue by 1 day
    // Station 5 (offset 11) -> not due yet
    {
      id: 'partial-overdue',
      date_memorized: '2026-06-10',
      status: ITEM_STATUS.ACTIVE,
      reviews_completed: ['3-2026-06-11']
    },
    // Archived item -> completely ignored
    {
      id: 'archived-item',
      date_memorized: '2026-05-01',
      status: ITEM_STATUS.ARCHIVED,
      reviews_completed: []
    }
  ];

  const overdue = Backlog.detectOverdueReviews(items, todayStr);
  assert.strictEqual(overdue.length, 1);
  assert.deepStrictEqual(overdue[0], {
    item_id: 'partial-overdue',
    station: 4,
    original_due_date: '2026-06-14',
    days_overdue: 1,
    station_priority: BACKLOG_STATION_PRIORITY[4]
  });
});

test('detectOverdueReviews sorts by BACKLOG_STATION_PRIORITY (3->4->5->6->7) then days_overdue ascending', () => {
  const todayStr = '2026-06-01';
  const items = [
    // Memorized 60 days ago (2026-04-02): stations 3,4,5,6,7 all overdue
    // s3: 59d, s4: 56d, s5: 49d, s6: 35d, s7: 5d
    {
      id: 'old-item',
      date_memorized: '2026-04-02',
      status: ITEM_STATUS.ACTIVE,
      reviews_completed: []
    },
    // Memorized 10 days ago (2026-05-22): s3 overdue by 9d, s4 overdue by 6d
    {
      id: 'mid-item',
      date_memorized: '2026-05-22',
      status: ITEM_STATUS.ACTIVE,
      reviews_completed: []
    },
    // Memorized 3 days ago (2026-05-29): s3 overdue by 2d
    {
      id: 'recent-item',
      date_memorized: '2026-05-29',
      status: ITEM_STATUS.ACTIVE,
      reviews_completed: []
    }
  ];

  const overdue = Backlog.detectOverdueReviews(items, todayStr);
  const summary = overdue.map(e => `${e.station}:${e.item_id}:${e.days_overdue}`);
  assert.deepStrictEqual(summary, [
    '3:recent-item:2',
    '3:mid-item:9',
    '3:old-item:59',
    '4:mid-item:6',
    '4:old-item:56',
    '5:old-item:49',
    '6:old-item:35',
    '7:old-item:5'
  ]);
});

test('buildQueue spreads items respecting dailyCapacity and auto-extends spreadDays when overloaded', () => {
  const makeOverdue = (count) =>
    Array.from({ length: count }, (_, i) => ({
      item_id: `item-${i + 1}`,
      station: 3,
      original_due_date: '2026-05-20',
      days_overdue: i + 1,
      station_priority: 1
    }));

  // Case 1: Fits within spreadDays (5 items, spreadDays=3, dailyCapacity=2 -> 2, 2, 1)
  const q1 = Backlog.buildQueue(makeOverdue(5), '2026-05-30', 3, 2);
  assert.strictEqual(q1.version, 1);
  assert.strictEqual(q1.spread_days, 3);
  assert.strictEqual(q1.daily_capacity, 2);
  assert.strictEqual(q1.total_items, 5);
  assert.deepStrictEqual(
    q1.items.map(i => i.rescheduled_date),
    ['2026-05-30', '2026-05-30', '2026-05-31', '2026-05-31', '2026-06-01']
  );
  assert.ok(q1.items.every(i => i.status === 'pending'));

  // Case 2: Exceeds spreadDays * dailyCapacity -> auto-extends actualSpreadDays
  // 10 items, spreadDays=3, dailyCapacity=3 (max 9) -> extends to 4 days (3, 3, 3, 1)
  const q2 = Backlog.buildQueue(makeOverdue(10), '2026-06-01', 3, 3);
  assert.strictEqual(q2.spread_days, 4);
  assert.strictEqual(q2.total_items, 10);
  const countsByDate = q2.items.reduce((acc, entry) => {
    acc[entry.rescheduled_date] = (acc[entry.rescheduled_date] || 0) + 1;
    return acc;
  }, {});
  assert.deepStrictEqual(countsByDate, {
    '2026-06-01': 3,
    '2026-06-02': 3,
    '2026-06-03': 3,
    '2026-06-04': 1
  });

  // Case 3: Default dailyCapacity falls back to BACKLOG_DAILY_CAPACITY
  const q3 = Backlog.buildQueue(makeOverdue(2), '2026-06-01', 3);
  assert.strictEqual(q3.daily_capacity, BACKLOG_DAILY_CAPACITY);
});

test('getTasksForDate, getQueueStats, and pruneQueue work accurately', () => {
  const allItems = [
    { id: 'i1', content_reference: 'Page 1', status: ITEM_STATUS.ACTIVE },
    { id: 'i2', content_reference: 'Page 2', status: ITEM_STATUS.ACTIVE },
    { id: 'i3', content_reference: 'Page 3', status: ITEM_STATUS.ACTIVE }
  ];

  const queue = {
    version: 1,
    created_at: '2026-06-01T00:00:00.000Z',
    spread_days: 3,
    daily_capacity: 5,
    total_items: 5,
    items: [
      { item_id: 'i1', station: 3, original_due_date: '2026-05-25', rescheduled_date: '2026-06-01', status: 'pending' },
      { item_id: 'i2', station: 4, original_due_date: '2026-05-26', rescheduled_date: '2026-06-02', status: 'pending' },
      { item_id: 'i3', station: 5, original_due_date: '2026-05-27', rescheduled_date: '2026-06-02', status: 'completed' },
      { item_id: 'missing', station: 3, original_due_date: '2026-05-28', rescheduled_date: '2026-06-02', status: 'pending' },
      { item_id: 'i1', station: 4, original_due_date: '2026-05-29', rescheduled_date: '2026-06-03', status: 'pending' }
    ]
  };

  // getTasksForDate: only pending entries on target date whose item exists
  const tasksJune2 = Backlog.getTasksForDate(queue, '2026-06-02', allItems);
  assert.strictEqual(tasksJune2.length, 1);
  assert.strictEqual(tasksJune2[0].item.id, 'i2');
  assert.strictEqual(tasksJune2[0].station, 4);
  assert.strictEqual(tasksJune2[0].originalDueDate, '2026-05-26');
  assert.strictEqual(tasksJune2[0].isCatchup, true);
  assert.deepStrictEqual(Backlog.getTasksForDate(null, '2026-06-02', allItems), []);

  // getQueueStats
  assert.deepStrictEqual(Backlog.getQueueStats(queue), { total: 5, remaining: 4 });
  assert.deepStrictEqual(Backlog.getQueueStats(null), { total: 0, remaining: 0 });

  // pruneQueue on today = '2026-06-02':
  // - removes past pending ('2026-06-01')
  // - removes completed ('2026-06-02', status='completed')
  // - keeps today pending ('2026-06-02') and future pending ('2026-06-03')
  const pruned = Backlog.pruneQueue(queue, '2026-06-02');
  assert.strictEqual(pruned.items.length, 3);
  assert.deepStrictEqual(
    pruned.items.map(e => `${e.item_id}@${e.rescheduled_date}`),
    ['i2@2026-06-02', 'missing@2026-06-02', 'i1@2026-06-03']
  );
  assert.strictEqual(Backlog.pruneQueue(null, '2026-06-02'), null);
});

// ============================================================================
// Summary
// ============================================================================
console.log(`\nResults: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
}
console.log('ALL TESTS PASSED');
