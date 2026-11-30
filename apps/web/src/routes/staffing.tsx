import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSession } from '../app/session.ts';
import { Alert } from '../components/ui/alert.tsx';
import workforceStrings from '../i18n/en/workforce.json';
import { registerStrings } from '../i18n/index.ts';
import { api } from '../lib/api.ts';
import { errorMessage } from '../lib/form.ts';
import { useFormats } from './reservations.tsx';

registerStrings(workforceStrings);

// Housekeeping cover on the Rota screen (Versions V3 "staffing recommendations"; T-181): the
// work expected each of the next 14 days, in minutes, against the people on the housekeeping
// rota. Rules only; the manager changes the rota above.

const TONE = {
  SHORT: 'text-critical font-medium',
  HEAVY: 'text-warning font-medium',
  RIGHT: 'text-success',
  NO_ROTA: 'text-text-muted',
} as const;

export function StaffingPanel() {
  const { t } = useTranslation();
  const f = useFormats();
  const { currentPropertyId } = useSession();
  const q = useQuery({
    queryKey: ['workforce', currentPropertyId ?? '', 'rota', 'staffing'],
    queryFn: () => api.call('getStaffingSuggestions', { query: { days: 14 } }),
  });
  const r = q.data;
  return (
    <section aria-labelledby="staffing-title" className="mt-8">
      <h2 id="staffing-title" className="font-semibold">
        {t('wf.staffing.title')}
      </h2>
      {r && (
        <p className="text-sm text-text-muted">
          {t('wf.staffing.hint', {
            departure: r.workload.departureMinutes,
            stayover: r.workload.stayoverMinutes,
            arrival: r.workload.arrivalMinutes,
            deep: r.workload.deepCleanMinutes,
            shift: r.workload.shiftMinutes,
          })}
        </p>
      )}
      {q.error && (
        <Alert tone="critical" className="mt-2">
          {errorMessage(q.error)}
        </Alert>
      )}
      {r && !r.department && <p className="mt-2 text-sm">{t('wf.staffing.noDepartment')}</p>}
      {r?.department && (
        <div className="mt-2 overflow-x-auto">
          <table className="text-sm" aria-label={t('wf.staffing.table')}>
            <thead>
              <tr>
                <th className="pr-3 text-left">{t('wf.staffing.day')}</th>
                <th className="px-2 text-right">{t('wf.staffing.departures')}</th>
                <th className="px-2 text-right">{t('wf.staffing.stayovers')}</th>
                <th className="px-2 text-right">{t('wf.staffing.arrivals')}</th>
                <th className="px-2 text-right">{t('wf.staffing.deepCleans')}</th>
                <th className="px-2 text-right">{t('wf.staffing.minutes')}</th>
                <th className="px-2 text-right">{t('wf.staffing.needed')}</th>
                <th className="px-2 text-right">{t('wf.staffing.onRota')}</th>
                <th className="px-2 text-left">{t('wf.staffing.cover')}</th>
                <th className="pl-2 text-left">{t('wf.staffing.frontDesk')}</th>
              </tr>
            </thead>
            <tbody>
              {r.days.map((d) => (
                <tr key={d.date}>
                  <th scope="row" className="pr-3 text-left font-normal">
                    {f.date(d.date)}
                  </th>
                  <td className="px-2 text-right">{d.departures}</td>
                  <td className="px-2 text-right">{d.stayovers}</td>
                  <td className="px-2 text-right">
                    {d.arrivals}
                    {d.expectedExtra > 0 && (
                      <span className="ml-1 text-xs text-text-muted">
                        {t('wf.staffing.extra', { count: d.expectedExtra })}
                      </span>
                    )}
                  </td>
                  <td className="px-2 text-right">{d.deepCleans}</td>
                  <td className="px-2 text-right">{d.minutes}</td>
                  <td className="px-2 text-right">{d.needed}</td>
                  <td className="px-2 text-right">{d.onRota}</td>
                  <td className={`px-2 ${TONE[d.verdict]}`}>
                    {t(`wf.staffing.verdict.${d.verdict}`, {
                      count: Math.abs(d.onRota - d.needed),
                    })}
                  </td>
                  <td className="pl-2 text-xs text-text-muted">
                    {t('wf.staffing.frontDeskDay', {
                      arrivals: d.frontDesk.arrivals,
                      departures: d.frontDesk.departures,
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
