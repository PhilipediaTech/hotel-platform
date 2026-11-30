import { beforeEach, describe, expect, it } from 'vitest';
import { resetDb, testDb } from '../../../test/db.ts';
import { errorOf } from '../../../test/helpers.ts';
import { inHouse } from '../../../test/in-house.ts';

// Staffing suggestions (Versions V3 "staffing recommendations"; T-181): housekeeping minutes
// for each coming day from the bookings and the forecast, against the housekeeping rota.

const db = testDb();
let now: Date;
const clock = () => new Date(now);

beforeEach(async () => {
  await resetDb(db);
  now = new Date('2026-11-10T20:00:00Z');
});

type Day = {
  date: string;
  departures: number;
  stayovers: number;
  arrivals: number;
  deepCleans: number;
  expectedExtra: number;
  minutes: number;
  needed: number;
  onRota: number;
  verdict: string;
  frontDesk: { arrivals: number; departures: number };
};
type Staffing = { department: { name: string } | null; workload: object; days: Day[] };

/** Ada in 101 (inHouse) from 10 to 12 November, the only room; a housekeeping department. */
async function hotel() {
  const h = await inHouse(db, clock);
  const hk = await db.department.create({
    data: { organisationId: h.org.id, propertyId: h.p1.id, code: 'HK', name: 'Housekeeping' },
  });
  const staffing = async () => h.ok<Staffing>(h.gm.get('/rotas/staffing?from=2026-11-10&days=3'));
  const profile = (name: string) =>
    h.ok<{ id: string }>(
      h.gm.send('/staff', {
        name,
        userId: null,
        departmentId: hk.id,
        jobTitle: 'Room attendant',
        employmentType: 'DAILY_PAID',
        startDate: '2026-01-05',
      }),
    );
  return { ...h, hk, staffing, profile };
}

const brief = (d: Day) => [d.date, d.minutes, d.needed, d.onRota, d.verdict];

describe('staffing suggestions (T-181)', () => {
  it('works out housekeeping minutes per day and compares them with the rota', async () => {
    const h = await hotel();
    // No housekeeping rota yet.
    const before = await h.staffing();
    expect(before.department?.name).toBe('Housekeeping');
    expect(before.days.map((d) => d.verdict)).toEqual(['NO_ROTA', 'NO_ROTA', 'NO_ROTA']);

    const shift = await h.ok<{ id: string }>(
      h.gm.send(`/rotas/${h.hk.id}/shifts`, { name: 'Day', startTime: '08:00', endTime: '16:00' }),
    );
    const kemi = await h.profile('Kemi Attendant');
    const tola = await h.profile('Tola Attendant');
    const assign = (staffId: string, date: string) =>
      h.ok(h.gm.send('/rotas/assignments', { shiftId: shift.id, staffId, date }));
    await assign(kemi.id, '2026-11-10');
    await assign(kemi.id, '2026-11-12');
    await assign(tola.id, '2026-11-12');

    const r = await h.staffing();
    expect(
      r.days.map((d) => [d.date, d.departures, d.stayovers, d.arrivals, d.deepCleans]),
    ).toEqual([
      // Ada arrives: one arrival check. She stays on: a stayover. She leaves: a departure clean,
      // and the empty room has a deep clean.
      ['2026-11-10', 0, 0, 1, 0],
      ['2026-11-11', 0, 1, 0, 0],
      ['2026-11-12', 1, 0, 0, 1],
    ]);
    // Defaults: arrival 10, stayover 20, departure 40, deep clean 90; 360 minutes a shift.
    expect(r.days.map(brief)).toEqual([
      ['2026-11-10', 10, 1, 1, 'RIGHT'],
      ['2026-11-11', 20, 1, 0, 'SHORT'],
      ['2026-11-12', 130, 1, 2, 'HEAVY'],
    ]);
    expect(r.days[2]?.frontDesk).toEqual({ arrivals: 0, departures: 1 });

    // The hotel's own minutes: a short shift needs more people.
    await h.ok(
      h.gm.put('/housekeeping/settings', {
        inspectionRequired: false,
        workload: {
          departureMinutes: 40,
          stayoverMinutes: 20,
          arrivalMinutes: 10,
          deepCleanMinutes: 90,
          shiftMinutes: 60,
        },
      }),
    );
    // Turning inspection on keeps the minutes.
    await h.ok(h.gm.put('/housekeeping/settings', { inspectionRequired: true }));
    const after = await h.staffing();
    expect(after.workload).toMatchObject({ shiftMinutes: 60 });
    expect(after.days.map(brief)[2]).toEqual(['2026-11-12', 130, 3, 2, 'SHORT']);
  });

  it('starts today or later and is for those who manage rotas', async () => {
    const h = await hotel();
    const past = await h.gm.get('/rotas/staffing?from=2026-11-01');
    expect(errorOf(past).message).toBe('Start today or later');
    expect((await h.gm.get('/rotas/staffing?days=29')).status).toBe(400);
    expect((await h.ok<Staffing>(h.gm.get('/rotas/staffing'))).days).toHaveLength(14);
    expect((await h.fd.get('/rotas/staffing')).status).toBe(403);
  });
});
