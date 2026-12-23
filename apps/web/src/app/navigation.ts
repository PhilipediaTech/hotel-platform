// Navigation model for the app shell (spec tab 5): menu items, role home screens and the
// phone bottom bar. Pure data + functions so it is unit-tested without rendering.
//
// Roles are hotel-editable bundles of permission codes, so the home screen is chosen from the
// user's permissions (priority order mirrors the tab 5 "Role home screens" table), not from
// the role's name. Spec issue 30.
//
// Permission codes follow the PRD; T-013 builds the permission catalogue and may adjust them.

/** The menu's headings, in the order shown (T-205: by department, so each list is short). */
export const NAV_GROUPS = [
  'overview',
  'frontDesk',
  'money',
  'rates',
  'messages',
  'rooms',
  'services',
  'staff',
  'settings',
] as const;
export type NavGroup = (typeof NAV_GROUPS)[number];

export interface NavItem {
  id: string;
  /** Route path; may carry a query for tabs inside one screen. */
  path: string;
  /** Visible if the user holds any of these codes. */
  anyOf: readonly string[];
  /** Left-rail group; null = only reachable from the phone bottom bar. */
  group: NavGroup | null;
  /** Tab 5 screen number and the backlog ticket that builds it. */
  screen: string;
  ticket: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    id: 'owner-home',
    path: '/owner',
    anyOf: ['owner.read'],
    group: 'overview',
    screen: 'S04',
    ticket: 'T-091',
  },
  {
    id: 'dashboard',
    path: '/dashboard',
    anyOf: ['report.dashboard'],
    group: 'overview',
    screen: 'S05',
    ticket: 'T-092',
  },
  {
    id: 'front-desk',
    path: '/front-desk',
    anyOf: ['frontdesk.read'],
    group: 'frontDesk',
    screen: 'S06',
    ticket: 'T-053',
  },
  {
    id: 'arrivals',
    path: '/front-desk?tab=arrivals',
    anyOf: ['frontdesk.read'],
    group: null,
    screen: 'S06',
    ticket: 'T-053',
  },
  {
    id: 'in-house',
    path: '/front-desk?tab=in-house',
    anyOf: ['frontdesk.read'],
    group: null,
    screen: 'S06',
    ticket: 'T-053',
  },
  {
    id: 'calendar',
    path: '/calendar',
    anyOf: ['frontdesk.read', 'reservation.create'],
    group: 'frontDesk',
    screen: 'S07',
    ticket: 'T-044',
  },
  {
    id: 'new-booking',
    path: '/bookings/new',
    anyOf: ['reservation.create'],
    group: 'frontDesk',
    screen: 'S08',
    ticket: 'T-044',
  },
  {
    id: 'day-use',
    path: '/bookings/day-use',
    anyOf: ['reservation.dayuse'],
    group: 'frontDesk',
    screen: 'S08',
    ticket: 'T-052',
  },
  {
    id: 'reservations',
    path: '/reservations',
    anyOf: ['frontdesk.read'],
    group: 'frontDesk',
    screen: 'S09',
    ticket: 'T-042',
  },
  {
    id: 'groups',
    path: '/groups',
    anyOf: ['group.manage', 'allotment.manage'],
    group: 'frontDesk',
    screen: 'S09',
    ticket: 'T-123',
  },
  {
    id: 'guests',
    path: '/guests',
    anyOf: ['guest.manage'],
    group: 'frontDesk',
    screen: 'S13',
    ticket: 'T-043',
  },
  {
    id: 'companies',
    path: '/companies',
    anyOf: ['company.manage'],
    group: 'frontDesk',
    screen: 'S13',
    ticket: 'T-043',
  },
  {
    id: 'folios',
    path: '/folios',
    anyOf: ['folio.read'],
    group: 'money',
    screen: 'S11',
    ticket: 'T-060',
  },
  {
    id: 'ar',
    path: '/ar',
    anyOf: ['ar.manage', 'ar.commission'],
    group: 'money',
    screen: 'S32',
    ticket: 'T-126',
  },
  {
    // T-160 (PRD M4-24): invoices to the tax authority, beside the city ledger.
    id: 'einvoices',
    path: '/einvoices',
    anyOf: ['einvoice.submit'],
    group: 'money',
    screen: 'S32',
    ticket: 'T-160',
  },
  {
    id: 'reconciliation',
    path: '/reconciliation',
    anyOf: ['recon.manage'],
    group: 'money',
    screen: 'S37',
    ticket: 'T-128',
  },
  {
    id: 'unmatched-transfers',
    path: '/folios?view=unmatched',
    anyOf: ['payment.capture'],
    group: 'money',
    screen: 'S11',
    ticket: 'T-071',
  },
  {
    id: 'shift',
    path: '/shift',
    anyOf: ['shift.open', 'shift.signoff'],
    group: 'money',
    screen: 'S14',
    ticket: 'T-061',
  },
  {
    id: 'night-audit',
    path: '/night-audit',
    anyOf: ['audit.run'],
    group: 'frontDesk',
    screen: 'S15',
    ticket: 'T-073',
  },
  {
    id: 'audit-exceptions',
    path: '/night-audit?view=exceptions',
    anyOf: ['audit.run'],
    group: null,
    screen: 'S15',
    ticket: 'T-073',
  },
  {
    id: 'housekeeping',
    path: '/housekeeping',
    anyOf: ['hk.read'],
    group: 'rooms',
    screen: 'S16',
    ticket: 'T-080',
  },
  {
    id: 'hk-assign',
    path: '/housekeeping?view=assign',
    anyOf: ['hk.assign'],
    group: null,
    screen: 'S16',
    ticket: 'T-080',
  },
  {
    id: 'my-rooms',
    path: '/my-rooms',
    anyOf: ['hk.work'],
    group: 'rooms',
    screen: 'S17',
    ticket: 'T-080',
  },
  {
    id: 'tasks',
    path: '/tasks',
    anyOf: ['task.create', 'task.work', 'task.assign'],
    group: 'rooms',
    screen: 'S18',
    ticket: 'T-082',
  },
  {
    id: 'maintenance',
    path: '/maintenance',
    anyOf: ['asset.manage', 'wo.work', 'pm.manage'],
    group: 'rooms',
    screen: 'S34',
    ticket: 'T-130',
  },
  {
    id: 'utilities',
    path: '/utilities',
    anyOf: ['utility.log'],
    group: 'rooms',
    screen: 'S35',
    ticket: 'T-132',
  },
  {
    // No screen of its own in tab 5: S17 has the attendant's lost item.
    id: 'lost-found',
    path: '/lost-found',
    anyOf: ['lostfound.manage'],
    group: 'rooms',
    screen: 'S17',
    ticket: 'T-133',
  },
  {
    // No screen of its own in tab 5: next to S18 tasks, whose CHECKLIST type it feeds.
    id: 'checklists',
    path: '/checklists',
    anyOf: ['checklist.manage', 'task.work'],
    group: 'rooms',
    screen: 'S18',
    ticket: 'T-134',
  },
  {
    id: 'staff',
    path: '/staff',
    anyOf: ['staff.manage'],
    group: 'staff',
    screen: 'S36',
    ticket: 'T-136',
  },
  {
    id: 'duties',
    path: '/duties',
    anyOf: ['staff.duty'],
    group: 'staff',
    screen: 'S36',
    ticket: 'T-137',
  },
  {
    id: 'rota',
    path: '/rota',
    anyOf: ['rota.manage'],
    group: 'staff',
    screen: 'S36',
    ticket: 'T-137',
  },
  {
    id: 'leave',
    path: '/leave',
    anyOf: ['leave.request', 'leave.approve'],
    group: 'staff',
    screen: 'S36',
    ticket: 'T-137',
  },
  {
    id: 'attendance',
    path: '/attendance',
    anyOf: ['attendance.clock', 'timesheet.approve', 'staff.manage'],
    group: 'staff',
    screen: 'S36',
    ticket: 'T-138',
  },
  {
    id: 'payroll',
    path: '/payroll',
    anyOf: ['timesheet.approve', 'staff.payitem', 'payroll.export'],
    group: 'staff',
    screen: 'S36',
    ticket: 'T-139',
  },
  {
    id: 'kitchen',
    path: '/kitchen',
    anyOf: ['pos.kitchen'],
    group: 'services',
    screen: 'S44',
    ticket: 'T-156',
  },
  {
    id: 'pos',
    path: '/pos',
    anyOf: ['pos.order', 'pos.shift'],
    group: 'services',
    screen: 'S33',
    ticket: 'T-142',
  },
  {
    // T-157 (PRD M8-07): what each menu item uses from stock.
    id: 'recipes',
    path: '/recipes',
    anyOf: ['pos.recipe'],
    group: 'services',
    screen: 'S33',
    ticket: 'T-157',
  },
  {
    id: 'pos-setup',
    path: '/pos/setup',
    anyOf: ['pos.setup'],
    group: 'services',
    screen: 'S33',
    ticket: 'T-141',
  },
  {
    id: 'stock',
    path: '/stock',
    anyOf: ['stock.manage', 'stock.requisition', 'stock.count', 'po.manage', 'stock.receive'],
    group: 'services',
    screen: 'S42',
    ticket: 'T-145',
  },
  {
    id: 'expenses',
    path: '/expenses',
    anyOf: ['expense.manage'],
    group: 'money',
    screen: 'S43',
    ticket: 'T-147',
  },
  {
    id: 'accounting',
    path: '/accounting',
    anyOf: ['accounting.export'],
    group: 'money',
    screen: 'S43',
    ticket: 'T-148',
  },
  {
    id: 'channels',
    path: '/channels',
    anyOf: ['channel.manage'],
    group: 'rates',
    screen: 'S41',
    ticket: 'T-151',
  },
  {
    // T-166 (Versions V2): partner API keys and webhooks, beside the channel manager.
    id: 'integrations',
    path: '/integrations',
    anyOf: ['integration.manage'],
    group: 'settings',
    screen: 'S41',
    ticket: 'T-166',
  },
  {
    id: 'my-jobs',
    path: '/tasks?assignee=me',
    anyOf: ['task.work'],
    group: null,
    screen: 'S18',
    ticket: 'T-082',
  },
  {
    id: 'report-fault',
    path: '/tasks/new?type=FAULT',
    anyOf: ['task.report', 'task.create'],
    group: null,
    screen: 'S19',
    ticket: 'T-082',
  },
  {
    id: 'handovers',
    path: '/handovers',
    anyOf: ['handover.manage'],
    group: 'frontDesk',
    screen: 'S20',
    ticket: 'T-083',
  },
  {
    id: 'approvals',
    path: '/approvals',
    anyOf: ['approval.decide'],
    group: 'overview',
    screen: 'S21',
    ticket: 'T-022',
  },
  {
    id: 'leakage',
    path: '/leakage',
    anyOf: ['leakage.review'],
    group: 'overview',
    screen: 'S22',
    ticket: 'T-090',
  },
  {
    id: 'rates',
    path: '/rates',
    anyOf: ['rate.manage'],
    group: 'rates',
    screen: 'S23',
    ticket: 'T-033',
  },
  {
    // T-162 (PRD M2-13): one plan in several properties; beside the rate calendar (S23).
    id: 'group-rates',
    path: '/group-rates',
    anyOf: ['rate.group.manage'],
    group: 'rates',
    screen: 'S23',
    ticket: 'T-162',
  },
  {
    // M14-13: no screen of its own in tab 5; it sits with the rate calendar (S23).
    id: 'price-suggestions',
    path: '/price-suggestions',
    anyOf: ['rate.manage'],
    group: 'rates',
    screen: 'S23',
    ticket: 'T-149',
  },
  {
    // T-161 (PRD M1-13, M12-07): the owner's group dashboard.
    id: 'group',
    path: '/group',
    anyOf: ['report.group'],
    group: 'overview',
    screen: 'S46',
    ticket: 'T-161',
  },
  {
    id: 'reports',
    path: '/reports',
    anyOf: ['report.dashboard', 'report.audit', 'report.tax', 'report.flash', 'report.ops'],
    group: 'overview',
    screen: 'S28',
    ticket: 'T-092',
  },
  {
    id: 'events',
    path: '/events',
    anyOf: ['event.enquiry', 'space.manage'],
    group: 'services',
    screen: 'S38',
    ticket: 'T-119',
  },
  {
    id: 'services',
    path: '/services',
    anyOf: ['folio.charge'],
    group: 'services',
    screen: 'S38',
    ticket: 'T-122',
  },
  {
    // T-155 (PRD M14-15): guest reviews and replies, beside messaging.
    id: 'reviews',
    path: '/reviews',
    anyOf: ['review.manage'],
    group: 'messages',
    screen: 'S29',
    ticket: 'T-155',
  },
  {
    id: 'inbox',
    path: '/inbox',
    anyOf: ['message.send'],
    group: 'messages',
    screen: 'S29',
    ticket: 'T-115',
  },
  {
    id: 'messages',
    path: '/messages',
    anyOf: ['message.send', 'template.manage'],
    group: 'messages',
    screen: 'S29',
    ticket: 'T-024',
  },
  {
    id: 'settings-booking-engine',
    path: '/settings/booking-engine',
    anyOf: ['bookingengine.manage'],
    group: 'rates',
    screen: 'S40',
    ticket: 'T-112',
  },
  {
    id: 'settings-rooms',
    path: '/settings/rooms',
    anyOf: ['room.manage', 'roomtype.manage'],
    group: 'settings',
    screen: 'S24',
    ticket: 'T-031',
  },
  {
    id: 'settings-finance',
    path: '/settings/finance',
    anyOf: ['tax.manage', 'fx.manage'],
    group: 'settings',
    screen: 'S25',
    ticket: 'T-032',
  },
  {
    id: 'setup',
    path: '/onboarding',
    anyOf: ['property.setup'],
    group: 'settings',
    screen: 'S02',
    ticket: 'T-030',
  },
  {
    id: 'settings-access',
    path: '/settings/access',
    anyOf: ['role.manage', 'user.invite'],
    group: 'settings',
    screen: 'S26',
    ticket: 'T-013',
  },
  {
    id: 'settings-imports',
    path: '/settings/imports',
    anyOf: ['import.run'],
    group: 'settings',
    screen: 'S03',
    ticket: 'T-034',
  },
  {
    id: 'settings-billing',
    path: '/settings/billing',
    anyOf: ['subscription.read'],
    group: 'settings',
    screen: 'S30',
    ticket: 'T-100',
  },
  {
    id: 'audit-log',
    path: '/audit',
    anyOf: ['audit.read'],
    group: 'settings',
    screen: 'S27',
    ticket: 'T-014',
  },
  {
    id: 'platform',
    path: '/platform',
    anyOf: ['platform.admin'],
    group: 'settings',
    screen: 'S31',
    ticket: 'T-100',
  },
  {
    id: 'partner',
    path: '/partner',
    anyOf: ['partner.read'],
    group: 'settings',
    screen: 'S47',
    ticket: 'T-110',
  },
];

export type HomeKey =
  | 'owner'
  | 'manager'
  | 'night-audit'
  | 'front-desk'
  | 'finance'
  | 'housekeeping'
  | 'attendant'
  | 'maintenance'
  | 'kitchen'
  | 'staff';

interface Home {
  key: HomeKey;
  /** First permission (in priority order) that selects this home. */
  when: string | null;
  /** Nav item the user lands on. */
  landing: string;
  /** Phone bottom bar, tab 5 "Bottom bar on phone" (V1 items only). */
  bottomBar: readonly string[];
}

/** Priority order: the first home whose `when` code the user holds wins. */
export const HOMES: readonly Home[] = [
  {
    key: 'owner',
    when: 'owner.read',
    landing: 'owner-home',
    bottomBar: ['owner-home', 'leakage', 'approvals', 'reports'],
  },
  {
    key: 'manager',
    when: 'report.dashboard',
    landing: 'dashboard',
    bottomBar: ['dashboard', 'tasks', 'approvals', 'reports'],
  },
  {
    key: 'night-audit',
    when: 'audit.run',
    landing: 'night-audit',
    bottomBar: ['night-audit', 'audit-exceptions', 'reports'],
  },
  {
    key: 'front-desk',
    when: 'frontdesk.read',
    landing: 'front-desk',
    bottomBar: ['arrivals', 'in-house', 'calendar', 'folios'],
  },
  // Tab 5 has a "Finance home" with no route; the folio list stands in (spec issue 30).
  {
    key: 'finance',
    when: 'folio.read',
    landing: 'folios',
    bottomBar: ['folios', 'shift', 'reports'],
  },
  {
    key: 'housekeeping',
    when: 'hk.assign',
    landing: 'housekeeping',
    bottomBar: ['housekeeping', 'hk-assign', 'tasks'],
  },
  {
    key: 'attendant',
    when: 'hk.work',
    landing: 'my-rooms',
    bottomBar: ['my-rooms', 'report-fault'],
  },
  {
    key: 'maintenance',
    when: 'task.work',
    landing: 'my-jobs',
    bottomBar: ['my-jobs', 'report-fault'],
  },
  // T-156: the Kitchen role lands on its display.
  { key: 'kitchen', when: 'pos.kitchen', landing: 'kitchen', bottomBar: ['kitchen'] },
  { key: 'staff', when: null, landing: 'tasks', bottomBar: ['tasks', 'report-fault'] },
];

const byId = new Map(NAV_ITEMS.map((item) => [item.id, item]));

export function navItem(id: string): NavItem {
  const item = byId.get(id);
  if (!item) throw new Error(`Unknown nav item ${id}`);
  return item;
}

function canSee(item: NavItem, permissions: ReadonlySet<string>): boolean {
  return item.anyOf.some((code) => permissions.has(code));
}

export function homeFor(permissions: Iterable<string>): Home {
  const held = new Set(permissions);
  const home = HOMES.find((h) => h.when === null || held.has(h.when));
  // The last entry has `when: null`, so find() always succeeds.
  return home ?? (HOMES[HOMES.length - 1] as Home);
}

/** Left-rail items the user may see, grouped in display order. */
export function railItems(permissions: Iterable<string>): { group: NavGroup; items: NavItem[] }[] {
  const held = new Set(permissions);
  return NAV_GROUPS.map((group) => ({
    group,
    items: NAV_ITEMS.filter((item) => item.group === group && canSee(item, held)),
  })).filter((g) => g.items.length > 0);
}

/** The menu heading a page is under: the longest path that matches (/pos/setup before /pos). */
export function groupOf(pathname: string): NavGroup | null {
  let best: NavItem | null = null;
  for (const item of NAV_ITEMS) {
    if (!item.group || item.path.includes('?')) continue;
    const inside = pathname === item.path || pathname.startsWith(`${item.path}/`);
    if (inside && (!best || item.path.length > best.path.length)) best = item;
  }
  return best?.group ?? null;
}

/** Phone bottom bar for the user's home, minus anything they can't open. */
export function bottomBarItems(permissions: Iterable<string>): NavItem[] {
  const held = new Set(permissions);
  return homeFor(held)
    .bottomBar.map(navItem)
    .filter((item) => canSee(item, held));
}

export function landingPath(permissions: Iterable<string>): string {
  return navItem(homeFor(permissions).landing).path;
}

/**
 * Where `/` goes: the setup wizard while the property is in setup and the user can finish it
 * (M1-02), else the role's home screen.
 */
export function startPath(permissions: Iterable<string>, propertyStatus: string | null): string {
  const held = new Set(permissions);
  if (propertyStatus === 'SETUP' && held.has('property.setup')) return navItem('setup').path;
  return landingPath(held);
}
