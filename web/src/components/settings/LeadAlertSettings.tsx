import React, { useState } from 'react';
import { XIcon } from 'lucide-react';
import { toast } from 'sonner';
import { defaultLeadAlerts, isEmail, MAX_LEAD_RECIPIENTS, readLeadAlerts, saveLeadAlerts, type LeadAlerts } from '../../data/lead-alerts';
import { inputClass, panelClass } from '../../utils/styles';
import { Button } from '../ui/Button';
import { Toggle } from '../ui/Toggle';

export function LeadAlertSettings() {
  const [draft, setDraft] = useState<LeadAlerts>(() => readLeadAlerts());
  const [entry, setEntry] = useState('');
  const [saving, setSaving] = useState(false);

  const add = (): LeadAlerts | null => {
    const email = entry.trim().toLowerCase();
    if (!email) return draft;
    if (!isEmail(email)) {
      toast.error(`“${entry.trim()}” is not a valid email address`);
      return null;
    }
    if (draft.emails.includes(email)) {
      setEntry('');
      return draft;
    }
    if (draft.emails.length >= MAX_LEAD_RECIPIENTS) {
      toast.error(`Add at most ${MAX_LEAD_RECIPIENTS} email addresses`);
      return null;
    }
    const next = { ...draft, emails: [...draft.emails, email] };
    setDraft(next);
    setEntry('');
    return next;
  };

  const save = async () => {
    const next = add();
    if (!next) return;
    setSaving(true);
    try {
      const { mailConfigured, ...settings } = next;
      const saved = await saveLeadAlerts({ ...defaultLeadAlerts(), ...settings });
      setDraft({ ...saved, mailConfigured: saved.mailConfigured ?? mailConfigured });
      toast.success('Enquiry alerts saved');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save enquiry alerts');
    } finally {
      setSaving(false);
    }
  };

  return <div className="max-w-2xl space-y-6">
    {draft.mailConfigured === false && <p role="status" className="rounded-xl bg-canvas px-4 py-3 text-sm text-ink-muted">
      Email is not set up on the server (FROM_MAIL and FROM_MAIL_PASSWORD). Your settings are saved, but no alerts are sent until it is.
    </p>}
    <section className={panelClass}>
      <h3 className="border-b border-line px-5 py-4 text-[16px] font-semibold">Send alerts to</h3>
      <div className="space-y-3 px-5 py-4">
        <p className="text-sm text-ink-subtle">These addresses get an email whenever a visitor submits a consultation or franchise form on the website.</p>
        <div className="flex gap-2">
          <input
            type="email"
            value={entry}
            placeholder="name@example.com"
            aria-label="Add an email address"
            className={`${inputClass} h-10 flex-1`}
            onChange={(e) => setEntry(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                add();
              }
            }}
          />
          <Button variant="secondary" onClick={() => add()}>Add</Button>
        </div>
        {draft.emails.length === 0
          ? <p className="text-sm text-ink-subtle">No addresses yet. No alerts are sent until you add one.</p>
          : <ul className="flex flex-wrap gap-2">
            {draft.emails.map((email) => <li key={email} className="inline-flex items-center gap-1 rounded-full bg-canvas py-1 pl-3 pr-1.5 text-sm">
              {email}
              <button type="button" aria-label={`Remove ${email}`} className="rounded-full p-1 hover:bg-line" onClick={() => setDraft({ ...draft, emails: draft.emails.filter((item) => item !== email) })}>
                <XIcon className="h-3.5 w-3.5" />
              </button>
            </li>)}
          </ul>}
      </div>
    </section>
    <section className={`${panelClass} space-y-2 px-5 py-4`}>
      <Toggle label="Consultation requests" description="Email when someone books a consultation" checked={draft.consultation} onChange={(consultation) => setDraft({ ...draft, consultation })} />
      <Toggle label="Franchise enquiries" description="Email when someone sends a franchise enquiry" checked={draft.franchise} onChange={(franchise) => setDraft({ ...draft, franchise })} />
    </section>
    <Button onClick={() => void save()} disabled={saving}>{saving ? 'Saving…' : 'Save enquiry alerts'}</Button>
  </div>;
}
