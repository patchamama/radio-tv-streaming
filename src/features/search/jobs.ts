import type { Account, Platform } from '../../shared/secrets'
import type { ProviderId } from './providers'

export const PUBLIC: ProviderId[] = ['cache', 'mediathek', 'podcasts', 'fyyd', 'gpodder', 'radio', 'archive']
export const PRIVATE: (ProviderId & Platform)[] = ['youtube', 'podcastindex', 'spotify']
export const ALL: ProviderId[] = [...PUBLIC, ...PRIVATE]

export interface Job {
  provider: ProviderId
  account?: Account
}

/** One search per public provider, plus one per stored credential. */
export const searchJobs = (accounts: Account[], _query?: string): Job[] => [
  ...PUBLIC.map((provider) => ({ provider })),
  ...PRIVATE.flatMap((provider) => accounts.filter((a) => a.platform === provider).map((account) => ({ provider, account }))),
]
