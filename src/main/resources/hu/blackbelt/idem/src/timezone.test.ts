import { addDays, differenceInDays, differenceInSeconds, parseISO, subDays } from 'date-fns';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEvalExpr } from './evaluate';

const evalExpr = createEvalExpr({
  dateFunctions: { addDays, subDays, parseISO, differenceInDays, differenceInSeconds },
});
const originalTimeZone = process.env.TZ;

function restoreTimeZone() {
  if (originalTimeZone === undefined) {
    // biome-ignore lint/performance/noDelete: assigning undefined would set the zone to "undefined"
    delete process.env.TZ;
  } else {
    process.env.TZ = originalTimeZone;
  }
}

// The offset proves that the zone is really in effect
describe.each([
  ['America/New_York', 240],
  ['UTC', 0],
  ['Europe/Budapest', -120],
  ['Asia/Tokyo', -540],
  ['Pacific/Kiritimati', -840],
])('Dates in %s', (timeZone, summerOffset) => {
  beforeEach(() => {
    process.env.TZ = timeZone;
    expect(new Date(2026, 6, 15).getTimezoneOffset()).toBe(summerOffset);
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreTimeZone();
  });

  it('compares a date attribute with a literal', () => {
    const self = { born: new Date(2026, 6, 15) };
    expect(evalExpr('self.born == `2026-07-15`', { self })).toBe(true);
    expect(evalExpr('self.born != `2026-07-15`', { self })).toBe(false);
    expect(evalExpr('self.born < `2026-07-15`', { self })).toBe(false);
    expect(evalExpr('self.born <= `2026-07-15`', { self })).toBe(true);
    expect(evalExpr('self.born > `2026-07-15`', { self })).toBe(false);
    expect(evalExpr('self.born >= `2026-07-15`', { self })).toBe(true);
    expect(evalExpr('self.born > `2026-07-14`', { self })).toBe(true);
    expect(evalExpr('self.born < `2026-07-16`', { self })).toBe(true);
  });

  it.each([
    ['just after midnight', new Date(0, 0, 1, 0, 30)],
    ['just before midnight', new Date(0, 0, 1, 23, 30)],
  ])('today is the local day %s', (_, time) => {
    vi.useFakeTimers({ now: new Date(2026, 6, 15, time.getHours(), time.getMinutes()) });
    expect(evalExpr('today')).toEqual(new Date(2026, 6, 15));
    expect(evalExpr('yesterday')).toEqual(new Date(2026, 6, 14));
    expect(evalExpr('tomorrow')).toEqual(new Date(2026, 6, 16));
    expect(evalExpr('today == `2026-07-15`')).toBe(true);
  });

  it('counts the difference of dates in days, also over daylight saving changes', () => {
    expect(evalExpr('`2026-07-15`!difference(`2026-07-01`)')).toBe(14);
    expect(evalExpr('`2026-04-01`!difference(`2026-03-01`)')).toBe(31);
    expect(evalExpr('`2026-11-15`!difference(`2026-10-15`)')).toBe(31);
    expect(evalExpr('self.born!difference(`2026-07-10`)', { self: { born: new Date(2026, 6, 15) } })).toBe(5);
  });

  it('keeps timestamps as points in time', () => {
    const self = { created: new Date(Date.UTC(2026, 6, 15, 22, 30)) };
    expect(evalExpr('self.created == `2026-07-15T22:30:00Z`', { self })).toBe(true);
    expect(evalExpr('`2026-07-15T12:00:10Z`!difference(`2026-07-15T12:00:00Z`)')).toBe(10);
  });
});

describe('Daylight saving starts at midnight', () => {
  // 2026-09-06 starts at 01:00 in Chile
  beforeEach(() => {
    process.env.TZ = 'America/Santiago';
    expect(new Date(2026, 8, 6).getHours()).toBe(1);
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreTimeZone();
  });

  it('counts days', () => {
    expect(evalExpr('`2026-09-06`!difference(`2026-09-04`)')).toBe(2);
  });

  it.each([
    [5, '`2026-09-04`', '`2026-09-05`', '`2026-09-06`'],
    [6, '`2026-09-05`', '`2026-09-06`', '`2026-09-07`'],
    [7, '`2026-09-06`', '`2026-09-07`', '`2026-09-08`'],
  ])('evaluates relative days on September %i', (day, yesterday, today, tomorrow) => {
    vi.useFakeTimers({ now: new Date(2026, 8, day, 12) });
    expect(evalExpr(`yesterday == ${yesterday}`)).toBe(true);
    expect(evalExpr(`today == ${today}`)).toBe(true);
    expect(evalExpr(`tomorrow == ${tomorrow}`)).toBe(true);
  });
});
