// 🗝️ Every key and setting the server reads, for "Keys on the server". Only "set or not" leaves the server, never a value.

import { hasKv } from './kv.js';
import type { KeyState } from './types.js';

const has = (k: string) => Boolean(process.env[k]?.trim());

const KEYS: (Omit<KeyState, 'set'> & { check?: () => boolean })[] = [
  { name: 'Access code', env: ['APP_ACCESS_TOKEN'], required: true, for: 'The password you type to open this page (make up a long one)',
    url: 'https://vercel.com/docs/projects/environment-variables' },
  { name: 'GitHub', env: ['GITHUB_TOKEN'], for: 'Commits, releases, checks, and turning scheduled jobs off and on (fine-grained: Actions read/write, Contents read)',
    url: 'https://github.com/settings/personal-access-tokens/new' },
  { name: 'Vercel', env: ['VERCEL_TOKEN'], for: 'Deploy status, addresses and the pause switch for Vercel apps',
    url: 'https://vercel.com/account/settings/tokens' },
  { name: 'Netlify', env: ['NETLIFY_TOKEN'], for: 'Deploy status for Netlify sites (optional)',
    url: 'https://app.netlify.com/user/applications#personal-access-tokens' },
  { name: 'Claude spend', env: ['ANTHROPIC_ADMIN_KEY'], for: 'Claude spend for all your apps together (admin key, organizations only; optional)',
    url: 'https://console.anthropic.com/settings/admin-keys' },
  { name: 'Upstash Redis', env: ['KV_REST_API_URL', 'KV_REST_API_TOKEN'], alt: ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'], check: hasKv,
    for: 'The kill switch every app checks (Vercel → Storage → Upstash Redis → connect to this project)', url: 'https://vercel.com/marketplace/upstash' },
  { name: 'Vercel team', env: ['VERCEL_TEAM_ID'], pin: true, for: 'Only to look in one Vercel team; without it your account and every team are searched',
    url: 'https://vercel.com/account/settings' },
  { name: 'GitHub owner', env: ['GITHUB_OWNER'], pin: true, for: 'Only if your repos move to another account (default Anis1988)', url: 'https://github.com/settings/profile' },
];

export const keyStatus = (): KeyState[] => KEYS.map(({ check, ...k }) => ({ ...k, set: check ? check() : k.env.every(has) }));
