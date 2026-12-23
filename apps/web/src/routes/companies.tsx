import { COMPANY_KINDS, CompanyBody, CompanyPatchBody, type CompanyItem } from '@hotel/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import type { z } from 'zod';
import { useSession } from '../app/session.ts';
import { Alert } from '../components/ui/alert.tsx';
import { Button } from '../components/ui/button.tsx';
import { Input } from '../components/ui/input.tsx';
import { Label } from '../components/ui/label.tsx';
import { api, ApiError } from '../lib/api.ts';
import { errorMessage } from '../lib/form.ts';
import { toMinor } from '../lib/money.ts';
import { Field } from './auth/layout.tsx';
import { fieldErrorsOf, serverErrors, validated, type FieldErrors } from './settings/room-form.ts';

// S13 Company profiles (PRD M3-16 basic; T-043): companies, travel agents and event clients
// with contacts and tax ID; credit limit, payment terms, commission, billing instructions and
// their negotiated rates (M3-16, M2-11; T-125).

type Company = z.output<typeof CompanyItem>;
type Kind = (typeof COMPANY_KINDS)[number];
type Contact = { name: string; role: string; phone: string; email: string };

const companiesKey = (propertyId: string | null) => ['companies', propertyId ?? ''];
const orNull = (v: string) => (v.trim() === '' ? null : v.trim());

export function CompaniesPage() {
  const { t } = useTranslation();
  const { currentPropertyId, permissions } = useSession();
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<Kind | ''>('');
  const [adding, setAdding] = useState(false);
  const list = useQuery({
    queryKey: [...companiesKey(currentPropertyId), q, kind],
    queryFn: async () =>
      (
        await api.call('listCompanies', {
          query: { ...(q ? { q } : {}), ...(kind ? { kind } : {}) },
        })
      ).data,
  });
  const canEdit = permissions.includes('company.manage');

  return (
    <section className="max-w-4xl">
      <h1 className="text-xl font-semibold">{t('companies.title')}</h1>
      <form
        role="search"
        className="mt-4 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setQ(text.trim());
        }}
      >
        <Input
          className="max-w-xs"
          aria-label={t('companies.search')}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <select
          aria-label={t('companies.kind')}
          className="h-10 rounded-md border border-border bg-surface px-3 text-sm"
          value={kind}
          onChange={(e) => setKind(e.target.value as Kind | '')}
        >
          <option value="">{t('companies.allKinds')}</option>
          {COMPANY_KINDS.map((k) => (
            <option key={k} value={k}>
              {t(`companies.kinds.${k}`)}
            </option>
          ))}
        </select>
        <Button type="submit">{t('guests.find')}</Button>
        {canEdit && !adding && (
          <Button variant="secondary" onClick={() => setAdding(true)}>
            {t('companies.add')}
          </Button>
        )}
      </form>
      {adding && <CompanyForm company={null} onDone={() => setAdding(false)} />}
      {list.error && <Alert tone="critical">{errorMessage(list.error)}</Alert>}
      {list.data && list.data.length === 0 && (
        <p className="mt-4 text-sm text-text-muted">{t('companies.none')}</p>
      )}
      {list.data && list.data.length > 0 && (
        <table aria-label={t('companies.title')} className="mt-4 w-full text-left text-sm">
          <thead className="border-b border-border text-text-muted">
            <tr>
              <th className="p-2 font-medium">{t('companies.name')}</th>
              <th className="p-2 font-medium">{t('companies.kind')}</th>
              <th className="p-2 font-medium">{t('companies.contact')}</th>
            </tr>
          </thead>
          <tbody>
            {list.data.map((c) => (
              <tr key={c.id} className="border-b border-border last:border-0">
                <td className="p-2">
                  <Link to={`/companies/${c.id}`} className="text-brand underline">
                    {c.name}
                  </Link>
                  {!c.active && (
                    <span className="ml-2 text-xs text-text-muted">{t('companies.inactive')}</span>
                  )}
                </td>
                <td className="p-2">{t(`companies.kinds.${c.kind}`)}</td>
                <td className="p-2">
                  {c.contacts[0] ? `${c.contacts[0].name} ${c.contacts[0].phone ?? ''}` : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export function CompanyProfilePage() {
  const { t } = useTranslation();
  const { companyId = '' } = useParams();
  const { currentPropertyId, permissions } = useSession();
  const company = useQuery({
    queryKey: [...companiesKey(currentPropertyId), 'one', companyId],
    queryFn: () => api.call('getCompany', { params: { companyId } }),
  });
  if (company.error) return <Alert tone="critical">{errorMessage(company.error)}</Alert>;
  if (!company.data) return <p className="text-sm text-text-muted">{t('shell.loading')}</p>;
  return (
    <section className="max-w-3xl">
      <p className="text-sm">
        <Link to="/companies" className="text-brand underline">
          {t('companies.title')}
        </Link>
      </p>
      <h1 className="mt-1 text-xl font-semibold">{company.data.name}</h1>
      <CompanyDetails company={company.data} canEdit={permissions.includes('company.manage')} />
      <NegotiatedRates companyId={company.data.id} />
    </section>
  );
}

/** The company as text, so a saved form closes; **Edit details** opens it again (T-205). */
function CompanyDetails({ company, canEdit }: { company: Company; canEdit: boolean }) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  if (editing) return <CompanyForm company={company} onDone={() => setEditing(false)} />;
  const terms = company.paymentTermsDays ?? null;
  const commission = company.commissionBps ?? null;
  const rows: [string, string | null][] = [
    ['kind', t(`companies.kinds.${company.kind}`)],
    ['taxId', company.taxId],
    [
      'creditLimit',
      company.creditLimitMinor
        ? (Number(company.creditLimitMinor) / 100).toLocaleString()
        : t('companies.noLimit'),
    ],
    ['paymentTerms', terms === null ? null : String(terms)],
    ...(company.kind === 'TRAVEL_AGENT'
      ? ([['commission', commission === null ? null : String(commission / 100)]] as [
          string,
          string | null,
        ][])
      : []),
    ['invoiceEmail', company.billingInstructions?.invoiceEmail ?? null],
    ['billingNotes', company.billingInstructions?.notes ?? null],
  ];
  return (
    <section
      aria-labelledby="company-details"
      className="mt-4 rounded-md border border-border bg-surface p-4"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="company-details" className="font-semibold">
          {t('companies.details')}
        </h2>
        {canEdit && (
          <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
            {t('guests.edit')}
          </Button>
        )}
      </div>
      <dl className="grid gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
        {rows.map(([name, value]) => (
          <div key={name}>
            <dt className="text-text-muted">{t(`companies.${name}`)}</dt>
            <dd>{value ?? '—'}</dd>
          </div>
        ))}
        <div className="sm:col-span-2">
          <dt className="text-text-muted">{t('companies.contacts')}</dt>
          {company.contacts.length === 0 && <dd>—</dd>}
          {company.contacts.map((c, i) => (
            <dd key={i}>{[c.name, c.role, c.phone, c.email].filter(Boolean).join(' · ')}</dd>
          ))}
        </div>
      </dl>
    </section>
  );
}

/** The company's own rates (M2-11): set up under Rates as kind Negotiated. */
function NegotiatedRates({ companyId }: { companyId: string }) {
  const { t } = useTranslation();
  const plans = useQuery({
    queryKey: ['rate-plans', 'for-company', companyId],
    queryFn: async () => (await api.call('listRatePlans')).data,
  });
  const mine = (plans.data ?? []).filter((p) => p.companyId === companyId);
  return (
    <section aria-label={t('companies.rates')} className="mt-6">
      <h2 className="font-semibold">{t('companies.rates')}</h2>
      {plans.data && mine.length === 0 && (
        <p className="text-sm text-text-muted">{t('companies.noRates')}</p>
      )}
      <ul className="mt-2 flex flex-col gap-1 text-sm">
        {mine.map((p) => (
          <li key={p.id}>
            <Link to={`/rates?plan=${p.id}`} className="text-brand underline">
              {p.code} · {p.name}
            </Link>
            {!p.active && <span className="text-text-muted"> · {t('companies.inactive')}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function CompanyForm({ company, onDone }: { company: Company | null; onDone: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { currentPropertyId } = useSession();
  const [kind, setKind] = useState<Kind>(company?.kind ?? 'COMPANY');
  const [name, setName] = useState(company?.name ?? '');
  const [taxId, setTaxId] = useState(company?.taxId ?? '');
  const [active, setActive] = useState(company?.active ?? true);
  const [limit, setLimit] = useState(
    company?.creditLimitMinor ? String(Number(company.creditLimitMinor) / 100) : '',
  );
  const [terms, setTerms] = useState(
    company?.paymentTermsDays !== null && company?.paymentTermsDays !== undefined
      ? String(company.paymentTermsDays)
      : '',
  );
  const [commission, setCommission] = useState(
    company?.commissionBps !== null && company?.commissionBps !== undefined
      ? String(company.commissionBps / 100)
      : '',
  );
  const [invoiceEmail, setInvoiceEmail] = useState(company?.billingInstructions.invoiceEmail ?? '');
  const [billingNotes, setBillingNotes] = useState(company?.billingInstructions.notes ?? '');
  const [contacts, setContacts] = useState<Contact[]>(
    (company?.contacts ?? []).map((c) => ({
      name: c.name,
      role: c.role ?? '',
      phone: c.phone ?? '',
      email: c.email ?? '',
    })),
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const payload = {
    kind,
    name,
    taxId: orNull(taxId),
    creditLimitMinor: limit.trim() ? (toMinor(limit) ?? limit) : null,
    paymentTermsDays: terms.trim() ? Number(terms) : null,
    commissionBps:
      kind === 'TRAVEL_AGENT' && commission.trim() ? Math.round(Number(commission) * 100) : null,
    billingInstructions: { invoiceEmail: orNull(invoiceEmail), notes: orNull(billingNotes) },
    contacts: contacts.map((c) => ({
      name: c.name,
      role: orNull(c.role),
      phone: orNull(c.phone),
      email: orNull(c.email),
    })),
  };
  const save = useMutation({
    mutationFn: async () =>
      company
        ? api.call('updateCompany', {
            params: { companyId: company.id },
            body: validated(CompanyPatchBody, { ...payload, active }),
          })
        : api.call('createCompany', { body: validated(CompanyBody, payload) }),
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: companiesKey(currentPropertyId) });
      if (company) {
        queryClient.setQueryData([...companiesKey(currentPropertyId), 'one', company.id], saved);
      }
      if (!company) void navigate(`/companies/${saved.id}`);
      onDone();
    },
    onError: (error) => setErrors(fieldErrorsOf(error)),
  });
  const update = (i: number, change: Partial<Contact>) =>
    setContacts((list) => list.map((c, j) => (j === i ? { ...c, ...change } : c)));
  const formError =
    save.error instanceof ApiError && Object.keys(serverErrors(save.error)).length === 0
      ? errorMessage(save.error)
      : null;

  return (
    <form
      noValidate
      aria-label={company ? t('companies.details') : t('companies.add')}
      className="mt-3 rounded-md border border-border bg-surface p-4"
      onSubmit={(e) => {
        e.preventDefault();
        setErrors({});
        save.mutate();
      }}
    >
      <div className="grid gap-x-4 sm:grid-cols-3">
        <div className="mb-4 flex flex-col gap-1">
          <Label htmlFor="company-kind">{t('companies.kind')}</Label>
          <select
            id="company-kind"
            className="h-10 rounded-md border border-border bg-surface px-3 text-sm"
            value={kind}
            onChange={(e) => setKind(e.target.value as Kind)}
          >
            {COMPANY_KINDS.map((k) => (
              <option key={k} value={k}>
                {t(`companies.kinds.${k}`)}
              </option>
            ))}
          </select>
        </div>
        <Field
          label={t('companies.name')}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors['name']}
        />
        <Field
          label={t('companies.taxId')}
          value={taxId}
          onChange={(e) => setTaxId(e.target.value)}
          error={errors['taxId']}
        />
      </div>
      <div className="grid gap-x-4 sm:grid-cols-3">
        <Field
          label={t('companies.creditLimit')}
          hint={t('companies.creditLimitHint')}
          inputMode="decimal"
          value={limit}
          onChange={(e) => setLimit(e.target.value)}
          error={errors['creditLimitMinor']}
        />
        <Field
          label={t('companies.paymentTerms')}
          type="number"
          min={0}
          value={terms}
          onChange={(e) => setTerms(e.target.value)}
          error={errors['paymentTermsDays']}
        />
        {kind === 'TRAVEL_AGENT' && (
          <Field
            label={t('companies.commission')}
            inputMode="decimal"
            value={commission}
            onChange={(e) => setCommission(e.target.value)}
            error={errors['commissionBps']}
          />
        )}
        <Field
          label={t('companies.invoiceEmail')}
          type="email"
          value={invoiceEmail}
          onChange={(e) => setInvoiceEmail(e.target.value)}
          error={errors['billingInstructions.invoiceEmail']}
        />
        <div className="sm:col-span-2">
          <Field
            label={t('companies.billingNotes')}
            hint={t('companies.billingNotesHint')}
            value={billingNotes}
            onChange={(e) => setBillingNotes(e.target.value)}
            error={errors['billingInstructions.notes']}
          />
        </div>
      </div>
      <fieldset className="mb-4">
        <legend className="mb-1 text-sm font-medium">{t('companies.contacts')}</legend>
        {contacts.map((c, i) => (
          <div key={i} className="grid items-end gap-x-3 sm:grid-cols-[1fr_1fr_1fr_1fr_auto]">
            <Field
              label={t('companies.contactName')}
              value={c.name}
              onChange={(e) => update(i, { name: e.target.value })}
            />
            <Field
              label={t('companies.role')}
              value={c.role}
              onChange={(e) => update(i, { role: e.target.value })}
            />
            <Field
              label={t('guests.phone')}
              type="tel"
              value={c.phone}
              onChange={(e) => update(i, { phone: e.target.value })}
            />
            <Field
              label={t('guests.email')}
              type="email"
              value={c.email}
              onChange={(e) => update(i, { email: e.target.value })}
            />
            <Button
              className="mb-4"
              size="sm"
              variant="ghost"
              onClick={() => setContacts((list) => list.filter((_, j) => j !== i))}
            >
              {t('companies.remove')}
            </Button>
          </div>
        ))}
        {errors['contacts'] && <p className="text-sm text-critical">{errors['contacts']}</p>}
        <Button
          size="sm"
          variant="secondary"
          onClick={() =>
            setContacts((list) => [...list, { name: '', role: '', phone: '', email: '' }])
          }
        >
          {t('companies.addContact')}
        </Button>
      </fieldset>
      {company && (
        <label className="mb-4 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
          {t('companies.active')}
        </label>
      )}
      {formError && (
        <Alert tone="critical" className="mb-3">
          {formError}
        </Alert>
      )}
      <div className="flex items-center gap-2">
        <Button type="submit" disabled={save.isPending}>
          {t('guests.save')}
        </Button>
        <Button variant="secondary" onClick={onDone}>
          {t('guests.cancel')}
        </Button>
      </div>
    </form>
  );
}
