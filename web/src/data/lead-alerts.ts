import { putCollection } from '../services/api';
import { apiMode } from '../services/mode';
import { readSession } from '../services/session';
import { readHydration, remember } from '../services/sync';
import { demoMode } from '../utils/demo';

/** Who is emailed when a website consultation or franchise form is submitted. */
export interface LeadAlerts {
  emails: string[];
  consultation: boolean;
  franchise: boolean;
  /** Read-only. False when the server has no mailbox set up, so nothing can be sent. */
  mailConfigured?: boolean;
}

export const MAX_LEAD_RECIPIENTS = 10;

export function defaultLeadAlerts(): LeadAlerts {
  return { emails: [], consultation: true, franchise: true };
}

export function isEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function readLeadAlerts(): LeadAlerts {
  return { ...defaultLeadAlerts(), ...(readHydration<Partial<LeadAlerts>>('leadAlerts') ?? {}) };
}

/** Saves right away so the admin sees a validation error. Throws with the server message. */
export async function saveLeadAlerts(value: LeadAlerts): Promise<LeadAlerts> {
  if (!apiMode || demoMode || !readSession()) {
    remember('leadAlerts', value);
    return value;
  }
  const saved = (await putCollection('leadAlerts', value)) as LeadAlerts;
  remember('leadAlerts', saved);
  return saved;
}
