/**
 * Master kill switch, for an app's server code (Vercel or Netlify functions, Node scripts).
 * Copy this file into the app, set APP_ID to the app's id in Master (server/catalog.ts), then:
 *   await stopIfPaused('ai')    before calling an AI
 *   await stopIfPaused('work')  at the start of a cron job / scheduled function / email send
 * The answer is kept 30 s. If Master can't be reached the app carries on (fail-open) and asks again 30 s later, so a
 * Master outage never adds the 1.5 s wait to every call.
 * MASTER_URL (env) overrides the address; MASTER_SWITCH=off turns the check off. The default must be Master's public
 * production domain: the team URL (master-app-anis-s-team1.vercel.app) is behind Vercel Authentication, so a server
 * asking it gets a login redirect instead of the switch.
 */
const APP_ID = 'your-app-id';
const MASTER_URL = (process.env.MASTER_URL || 'https://master-app-beige.vercel.app').replace(/\/$/, '');

export type MasterSwitch = { ai: boolean; work: boolean };
let last: { at: number; s: MasterSwitch } | null = null;

export async function masterSwitch(): Promise<MasterSwitch> {
  if (process.env.MASTER_SWITCH === 'off') return { ai: false, work: false };
  if (last && Date.now() - last.at < 30_000) return last.s;
  try {
    const res = await fetch(`${MASTER_URL}/api/flags?app=${APP_ID}`, { signal: AbortSignal.timeout(1500), redirect: 'manual' });
    if (!res.ok) throw new Error(`Master answered ${res.status}`);
    const j = (await res.json()) as Partial<MasterSwitch>;
    last = { at: Date.now(), s: { ai: j.ai === true, work: j.work === true } };
  } catch {
    // Keep the last answer (or "run") for 30 s instead of asking again on every call.
    last = { at: Date.now(), s: last?.s ?? { ai: false, work: false } };
  }
  return last.s;
}

export class PausedByMaster extends Error {
  constructor(what: 'ai' | 'work') {
    super(what === 'ai' ? 'AI is paused from Master right now. Try again later.' : 'This app is paused from Master right now.');
    this.name = 'PausedByMaster';
  }
}

/** Throws PausedByMaster when Master says stop. */
export async function stopIfPaused(what: 'ai' | 'work'): Promise<void> {
  const s = await masterSwitch();
  // A paused app makes no AI calls either.
  if (what === 'ai' ? s.ai || s.work : s.work) throw new PausedByMaster(what);
}
