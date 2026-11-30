import {
  addDays,
  DEFAULT_HK_WORKLOAD,
  housekeepingSettingsOf,
  localDate,
  type StaffingDay,
} from '@hotel/shared';
import type { z } from 'zod';
import type { Clock } from '../../core/clock.ts';
import type { Db } from '../../core/db.ts';
import { AppError } from '../../core/errors.ts';
import type { TenantContext } from '../../core/tenancy.ts';
import type { TenantDb } from '../../core/tenant-db.ts';
import { DEEP_CLEANS_PER_DAY } from '../housekeeping/service.ts';
import { paceReport } from '../reports/pace.ts';

// Staffing suggestions (Versions V3 "staffing recommendations"; T-181; Philip approved the
// story and chose minutes per job, 2026-11-27 and 2026-11-30). For each coming day, the
// housekeeping work the daily board will hold, in minutes, against the people on the
// housekeeping rota. Rules only, the same as the board:
// - a DEPARTURE clean for each stay leaving that day;
// - a STAYOVER for each guest staying on (arrived before, leaving after);
// - an ARRIVAL check for each arrival beyond the rooms vacated that day (a vacated room is
//   cleaned as a departure and given to the arriving guest);
// - DEEP_CLEANS while rooms stand empty, as the board adds them;
// - the forecast's extra rooms (T-179) arrive that day and leave the next (late bookings are
//   mostly short stays).
// Needed shifts = minutes over the minutes one shift holds, rounded up. The manager changes
// the rota; nothing is assigned from here.

export interface StaffingDeps {
  db: Db;
  tenantDb: TenantDb;
  clock: Clock;
}

type Day = z.input<typeof StaffingDay>;

const LIVE = ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT'] as const;
const day = (d: Date) => d.toISOString().slice(0, 10);

export async function staffingSuggestions(
  deps: StaffingDeps,
  tenant: TenantContext,
  q: { from?: string | undefined; days: number },
) {
  const db = deps.tenantDb;
  const property = await db.property.findUniqueOrThrow({ where: { id: tenant.propertyId } });
  const today = localDate(deps.clock(), property.timeZone);
  const from = q.from ?? today;
  if (from < today) {
    throw new AppError('VALIDATION_ERROR', 'Start today or later', {
      issues: [{ path: 'query.from', code: 'custom', message: 'Start today or later' }],
    });
  }
  const dates = Array.from({ length: q.days }, (_, i) => addDays(from, i));
  const last = dates.at(-1) ?? from;
  const workload = housekeepingSettingsOf(property.settings).workload ?? DEFAULT_HK_WORKLOAD;

  // The night before the first day too: its extra rooms leave on the first day.
  const firstNight = from > today ? addDays(from, -1) : from;
  const [pace, stays, department] = await Promise.all([
    paceReport(deps, tenant, { from: firstNight, days: q.days + (firstNight < from ? 1 : 0) }),
    db.stay.findMany({
      where: {
        isDayUse: false,
        status: { in: [...LIVE] },
        arrival: { lte: new Date(last) },
        departure: { gte: new Date(from) },
      },
      select: { arrival: true, departure: true },
    }),
    db.department.findFirst({ where: { code: 'HK' }, select: { id: true, name: true } }),
  ]);
  const nights = new Map(pace.nights.map((n) => [n.date, n]));
  const extraOn = (date: string) => {
    const n = nights.get(date);
    return n ? Math.max(0, n.forecast.rooms - n.rooms) : 0;
  };

  const rota = department
    ? await db.shiftAssignment.findMany({
        where: {
          status: { not: 'REMOVED' },
          date: { gte: new Date(from), lte: new Date(last) },
          pattern: { departmentId: department.id },
        },
        select: { date: true, staffId: true },
      })
    : [];
  const hasRota = department
    ? (await db.rotaPattern.count({ where: { departmentId: department.id, active: true } })) > 0
    : false;
  const onRota = new Map<string, Set<string>>();
  for (const a of rota) {
    const d = day(a.date);
    onRota.set(d, (onRota.get(d) ?? new Set()).add(a.staffId));
  }

  const out: Day[] = dates.map((date) => {
    let leaving = 0;
    let arriving = 0;
    let staying = 0;
    for (const s of stays) {
      const a = day(s.arrival);
      const d = day(s.departure);
      if (d === date) leaving++;
      if (a === date) arriving++;
      if (a < date && d > date) staying++;
    }
    const extraIn = extraOn(date);
    const extraOut = extraOn(addDays(date, -1));
    const departures = leaving + extraOut;
    const arrivals = Math.max(0, arriving + extraIn - departures);
    const night = nights.get(date);
    const empty = night ? Math.max(0, night.roomsAvailable - night.forecast.rooms) : 0;
    const deepCleans = Math.min(DEEP_CLEANS_PER_DAY, empty);
    const minutes =
      departures * workload.departureMinutes +
      staying * workload.stayoverMinutes +
      arrivals * workload.arrivalMinutes +
      deepCleans * workload.deepCleanMinutes;
    const needed = Math.ceil(minutes / workload.shiftMinutes);
    const people = onRota.get(date)?.size ?? 0;
    return {
      date,
      departures,
      stayovers: staying,
      arrivals,
      deepCleans,
      expectedExtra: extraIn,
      minutes,
      needed,
      onRota: people,
      verdict: !hasRota
        ? 'NO_ROTA'
        : people < needed
          ? 'SHORT'
          : people > needed
            ? 'HEAVY'
            : 'RIGHT',
      frontDesk: { arrivals: arriving + extraIn, departures },
    };
  });
  return { department, workload, days: out };
}
