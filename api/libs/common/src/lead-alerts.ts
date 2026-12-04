/** Who is emailed when a website consultation or franchise form is submitted. */
export interface LeadAlerts {
  emails: string[];
  consultation: boolean;
  franchise: boolean;
}

export const MAX_LEAD_RECIPIENTS = 10;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function defaultLeadAlerts(): LeadAlerts {
  return { emails: [], consultation: true, franchise: true };
}

export function isEmail(value: string): boolean {
  return value.length <= 254 && EMAIL.test(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function cleanEmails(value: unknown): { emails: string[]; invalid: string[] } {
  const seen = new Set<string>();
  const invalid: string[] = [];
  const list = Array.isArray(value) ? value : [];
  for (const item of list) {
    if (typeof item !== 'string') continue;
    const email = item.trim().toLowerCase();
    if (!email) continue;
    if (!isEmail(email)) {
      invalid.push(item.trim());
      continue;
    }
    seen.add(email);
  }
  return { emails: [...seen], invalid };
}

/** Read a stored value leniently: bad addresses are dropped. Used on the send path. */
export function normalizeLeadAlerts(value: unknown): LeadAlerts {
  const base = defaultLeadAlerts();
  if (!isRecord(value)) return base;
  return {
    emails: cleanEmails(value.emails).emails.slice(0, MAX_LEAD_RECIPIENTS),
    consultation: typeof value.consultation === 'boolean' ? value.consultation : base.consultation,
    franchise: typeof value.franchise === 'boolean' ? value.franchise : base.franchise,
  };
}

/** Validate an admin save. Returns the clean value, or a message for the first problem. */
export function validateLeadAlerts(value: unknown): { ok: true; value: LeadAlerts } | { ok: false; error: string } {
  if (!isRecord(value)) return { ok: false, error: 'Enquiry alert settings must be an object' };
  const { emails, invalid } = cleanEmails(value.emails);
  if (invalid.length) return { ok: false, error: `“${invalid[0]}” is not a valid email address` };
  if (emails.length > MAX_LEAD_RECIPIENTS) return { ok: false, error: `Add at most ${MAX_LEAD_RECIPIENTS} email addresses` };
  const base = defaultLeadAlerts();
  return {
    ok: true,
    value: {
      emails,
      consultation: typeof value.consultation === 'boolean' ? value.consultation : base.consultation,
      franchise: typeof value.franchise === 'boolean' ? value.franchise : base.franchise,
    },
  };
}
