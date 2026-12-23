import { ChevronDown } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, useLocation, useNavigationType, NavigationType } from 'react-router';
import {
  bottomBarItems,
  groupOf,
  railItems,
  type NavGroup,
  type NavItem,
} from '../../app/navigation.ts';
import { useSession } from '../../app/session.ts';
import { cn } from '../../lib/cn.ts';
import {
  GettingStartedBanner,
  OfflineBanner,
  SupportBanner,
  SuspendedBanner,
  UpdateBanner,
} from './banners.tsx';
import { NoticeBar } from './notice-bar.tsx';
import { PendingChanges } from '../../offline/pending-changes.tsx';
import { PropertyContext, TopBar } from './top-bar.tsx';

function railLinkClass({ isActive }: { isActive: boolean }) {
  return cn(
    'flex h-10 items-center rounded-md px-3 text-sm',
    isActive
      ? 'bg-brand-subtle font-semibold text-brand-strong'
      : 'text-text hover:bg-surface-muted',
  );
}

/** A menu this short is shown whole, without headings to open or a search box. */
const SHORT_MENU = 10;

/**
 * The main menu (T-205): stays in place while the page scrolls, with one heading per
 * department. The heading of the open page is open; the search box finds a page by name.
 */
function LeftRail() {
  const { t } = useTranslation();
  const { permissions } = useSession();
  const { pathname } = useLocation();
  const groups = railItems(permissions);
  const short = groups.reduce((n, g) => n + g.items.length, 0) <= SHORT_MENU;
  const here = groupOf(pathname);
  const [open, setOpen] = useState<ReadonlySet<NavGroup>>(new Set(here ? [here] : []));
  const [shownFor, setShownFor] = useState(here);
  const [text, setText] = useState('');
  // Moving to a page under another heading opens that heading.
  if (here !== shownFor) {
    setShownFor(here);
    if (here) setOpen((o) => new Set([...o, here]));
  }
  const wanted = text.trim().toLowerCase();
  const shown = wanted
    ? groups
        .map((g) => ({
          ...g,
          items: g.items.filter((i) => t(`nav.${i.id}`).toLowerCase().includes(wanted)),
        }))
        .filter((g) => g.items.length > 0)
    : groups;
  const toggle = (group: NavGroup) =>
    setOpen((o) => {
      const next = new Set(o);
      if (!next.delete(group)) next.add(group);
      return next;
    });
  return (
    <nav
      aria-label={t('shell.mainNav')}
      className="hidden w-60 shrink-0 border-r border-border bg-surface md:block print:hidden"
    >
      <div className="sticky top-14 max-h-[calc(100dvh-3.5rem)] overflow-y-auto p-3">
        {!short && (
          <input
            type="search"
            aria-label={t('shell.findPage')}
            placeholder={t('shell.findPage')}
            className="mb-3 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        )}
        {shown.length === 0 && wanted && (
          <p className="px-3 text-sm text-text-muted">{t('shell.noPage')}</p>
        )}
        {shown.map(({ group, items }) => {
          const expanded = short || wanted !== '' || open.has(group);
          const heading = t(`navGroup.${group}`);
          return (
            <section key={group} className={short ? 'mb-4' : 'mb-1'}>
              <h2 className="text-sm font-semibold">
                {short || wanted ? (
                  <span className="block px-3 py-1 text-xs text-text-muted">{heading}</span>
                ) : (
                  <button
                    type="button"
                    aria-expanded={expanded}
                    className="flex h-10 w-full items-center justify-between rounded-md px-3 text-left hover:bg-surface-muted"
                    onClick={() => toggle(group)}
                  >
                    {heading}
                    <ChevronDown
                      aria-hidden
                      className={cn('size-4 text-text-muted', expanded && 'rotate-180')}
                    />
                  </button>
                )}
              </h2>
              {expanded && (
                <ul className={short ? undefined : 'mb-2 ml-3 border-l border-border pl-1'}>
                  {items.map((item) => (
                    <li key={item.id}>
                      <NavLink to={item.path} className={railLinkClass} onClick={() => setText('')}>
                        {t(`nav.${item.id}`)}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </nav>
  );
}

/** A page opened from a link starts at its top; Back returns to where the reader was. */
function useTopOfNewPage() {
  const { pathname } = useLocation();
  const how = useNavigationType();
  useEffect(() => {
    if (how !== NavigationType.Pop) document.documentElement.scrollTop = 0;
    // Only a new page: filters and tabs change the query and keep the place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
}

function BottomTabBar({ items }: { items: NavItem[] }) {
  const { t } = useTranslation();
  if (items.length === 0) return null;
  return (
    <nav
      aria-label={t('shell.quickNav')}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
    >
      <ul className="flex">
        {items.map((item) => (
          <li key={item.id} className="flex-1">
            <NavLink
              to={item.path}
              className={({ isActive }) =>
                cn(
                  'flex min-h-touch items-center justify-center px-1 text-center text-xs',
                  isActive ? 'font-semibold text-brand-strong' : 'text-text-muted',
                )
              }
            >
              {t(`nav.${item.id}`)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** App shell (tab 5): top bar, left rail on desktop, bottom tab bar on phones, banners. */
export function AppShell() {
  const { t } = useTranslation();
  const session = useSession();
  useTopOfNewPage();
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2"
      >
        {t('shell.skipToContent')}
      </a>
      {/* Printed pages (QR sheets, documents) show only the content. */}
      <div className="sticky top-0 z-30 print:hidden">
        <TopBar />
      </div>
      <div className="print:hidden">
        {/* Phones: the property context chip does not fit in the top bar. */}
        <PropertyContext className="flex border-b border-border bg-surface px-4 py-1 sm:hidden" />
        <SupportBanner />
        <SuspendedBanner />
        <OfflineBanner />
        <PendingChanges />
        <UpdateBanner />
        <GettingStartedBanner />
        {session.preview && (
          <p className="bg-surface-sunken px-4 py-1 text-xs text-text-muted">
            {t('shell.devPreview')}
          </p>
        )}
      </div>
      <div className="flex flex-1">
        <LeftRail />
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 p-4 pb-20 md:p-6 md:pb-6 print:p-0">
          <Outlet />
        </main>
      </div>
      <NoticeBar />
      <BottomTabBar items={bottomBarItems(session.permissions)} />
    </div>
  );
}
