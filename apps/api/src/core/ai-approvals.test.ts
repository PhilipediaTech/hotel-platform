import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

// The approvals rule (PRD M14 rules; Versions V3 "Human approval mandatory for refunds,
// payments, rates, payroll and cancellations"; T-183): AI features never change data without
// a person's confirmation, except the tentative hold in M14-10. Each AI caller and each tool the
// model can run was checked against the rule; a new one fails here until it is checked too.

const SRC = join(import.meta.dirname, '..');

/** Every file that calls the model, and why it keeps to the rule. */
const AI_CALLERS: Record<string, string> = {
  'modules/bookingengine/assistant.ts':
    'M14-10 assistant: availability, the tentative hold (the one exception) and hand-over only',
  'modules/handovers/summary.ts': 'returns a summary; saves nothing',
  'modules/notifications/draft.ts': 'fills the reply box; staff edit and send',
  'modules/owner/ai.ts': 'report tools only, and the morning summary message',
  'modules/reports/pace-note.ts': 'returns a note; saves nothing',
  'modules/reservations/id-scan.ts': 'returns the fields read; front desk saves them',
  'modules/reviews/service.ts': 'saves a draft only; the GM sends the reply',
  'modules/search/ask.ts': 'search tools only',
  'modules/tasks/suggest.ts': 'fills the new-task form; the person submits it',
};

/** Tools the model may run that only read. */
const READ_TOOLS = [
  'check_availability',
  'hand_over_to_staff', // flags the thread for staff
  'get_dashboard',
  'get_flash_report',
  'get_cashier_report',
  'get_trial_balance',
  'get_tax_report',
  'find_guests',
  'find_bookings',
  'find_rooms',
  'find_tasks',
];

/** Tools that write: only the M14-10 tentative hold, paid by the guest through the link. */
const WRITE_TOOLS = ['create_hold'];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return sourceFiles(path);
    return e.name.endsWith('.ts') && !e.name.endsWith('.test.ts') ? [path] : [];
  });
}

const files = sourceFiles(SRC).map((path) => ({
  name: relative(SRC, path).replaceAll('\\', '/'),
  text: readFileSync(path, 'utf8'),
}));

describe('AI never changes data without a person (T-183)', () => {
  it('knows every file that calls the model', () => {
    const callers = files.filter((f) => /\.generate\(/.test(f.text)).map((f) => f.name);
    // A new name here: check it against the rule, then add it to AI_CALLERS with the reason.
    expect(callers.sort()).toEqual(Object.keys(AI_CALLERS).sort());
  });

  it('lets the model run only read tools, and the M14-10 hold', () => {
    const tools = files.flatMap((f) =>
      [...f.text.matchAll(/\bname: '([a-z]+_[a-z_]+)'/g)].map((m) => m[1]),
    );
    // A new tool: if it changes data, a person must confirm it before it does.
    expect(tools.sort()).toEqual([...READ_TOOLS, ...WRITE_TOOLS].sort());
  });
});
