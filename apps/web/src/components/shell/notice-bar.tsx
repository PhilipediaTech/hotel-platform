import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, X } from 'lucide-react';
import { dismissNotice, useNotice } from '../../app/notices.ts';

const SHOWN_MS = 6000;

/** The "Saved" message (T-205), in view wherever the page is scrolled to. */
export function NoticeBar() {
  const { t } = useTranslation();
  const notice = useNotice();
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(dismissNotice, SHOWN_MS);
    return () => clearTimeout(timer);
  }, [notice]);
  return (
    // The live region stays on the page, so screen readers announce what appears in it.
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-16 z-50 flex justify-center px-4 md:bottom-6 print:hidden"
    >
      {notice && (
        <div
          key={notice.id}
          className="pointer-events-auto flex items-center gap-2 rounded-md bg-text py-2 pl-4 pr-2 text-sm text-surface shadow-lg"
        >
          <CheckCircle2 aria-hidden className="size-4 shrink-0" />
          <span>{t(`notices.${notice.kind}`)}</span>
          <button
            type="button"
            aria-label={t('notices.dismiss')}
            className="rounded p-1"
            onClick={dismissNotice}
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}
