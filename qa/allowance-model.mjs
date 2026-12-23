// Offline prototype. All amounts are integer millionths of a dollar.
// A reservation is a claim on the budget, never a charge or a billing action.
import { MEMBER_CAP, SALE_ROOM, MAX_BYTES, worstCase, TRIAL_CAP, MEMBERS_ONLY } from '../server/premium.js';

export const price = worstCase(MAX_BYTES);

export function capacity({ budget, spent, held, commitments }) {
  const free = budget - spent - held - commitments;
  return {
    free,
    sale: free >= SALE_ROOM,
    trial: free >= TRIAL_CAP && budget - free + TRIAL_CAP <= budget * MEMBERS_ONLY // money set aside counts as used, as in money() in server/premium.js
  };
}

// Keep enough calendar money for unused reads AND the next period when
// renewal falls before next UTC month. Repeats never use a plan credit.
export function canRepeat({ remaining, renewalThisMonth, calendarUsed, periodUsed, free }) {
  const unused = remaining * price;
  return price <= free &&
    periodUsed + price + unused <= MEMBER_CAP &&
    calendarUsed + price + unused + (renewalThisMonth ? SALE_ROOM : 0) <= MEMBER_CAP;
}
