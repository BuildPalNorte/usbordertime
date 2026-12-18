<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## How this app fits together

Border Time shows live U.S. land-port wait times from the public CBP feed. Signing in is optional. A visit with no session renders the wallet as a guest (`GuestEntry`, `LiveWallet` with `userId` null): live waits, saved bridges and bookmarks kept in this browser, and Exchange all work. `SignInNudge` on the wallet suggests Google sign-in (dismissal holds 3 days, `lib/sign-in-nudge-store.ts`). Alerts, schedules, and Ask need an account and show a sign-in prompt in a guest visit (`useSignedIn()` from `account-context.tsx`, `GuestPane`). Google sign-in goes through Better Auth in this app (`lib/auth`). A sign-in visit upserts `profile` (id, email, name, image), keyed to the auth user. A profile created on that visit still owes an answer for how they found the app (`referral`), then whether to find their closest bridges from their location or pick them by hand (`location_pending`); the bridges stay behind those questions until they answer both. Later visits do not ask again, and accounts that already existed are not asked. A shared crossing link also carries the sharer's account id (`from`). A profile created from that link stores it as `referred_by`. An account that already existed does not. A campaign link carries a short code (`c`) for a campaign an admin created. A profile created from that link stores it as `campaign`. An account that already existed does not. `/admin` shows how many accounts each campaign brought in, and how many browsers opened the link. Saved crossings, city bookmarks, and the language choice are saved on that account's `preference` row and mirrored in the browser. Appearance follows the device color scheme. The browser copy, plus the language cookie, lets the next visit render before the account is read. The Exchange tab (`/exchange`) converts dollars and pesos with a rate the browser fetches straight from exchangerate.dev; the last good rate is kept in the browser. The Ask tab (`/ask`) sends a signed-in rider's question to OpenAI, with the live snapshot as context. A spoken question is turned into text by the browser first; only that text is sent. Wait alerts (`wait_alert`) and each device's push address (`push_subscription`) are kept per account. Schedules (`schedule`: a time, days, a lane, a set of bridges, and an optional name) are kept per account too. A cron every 15 minutes compares alerts with the cached snapshot, sends the schedules that are due, and sends Web Push. Visit streaks (`streak`: current run, longest run, total days, last day) are kept per account. `StreakSync` posts to `/api/streak` once per local day, using the browser's time zone, and `lib/streak.ts` holds the day math. The current Nuevo and Viejo playlist addresses live in `camera_stream`, shared across accounts. `getCameraStreams()` caches them until a 404 lookup replaces the row.

Before changing a seam, read the matching rule in `.cursor/rules/`. Each one is the short version of how that code works.

| If you are changing… | Read |
| --- | --- |
| The CBP fetch, cache, or `/api/wait-times` | `cbp-feed.mdc` |
| Lane modes, wait colors, or crossing names | `lanes.mdc` |
| The wallet or city bookmarks | `saved-state.mdc` |
| English or Spanish copy, the locale, or appearance | `copy.mdc` |
| The wallet screen, cards, motion, or live cameras | `wallet-ui.mdc` |
| Wait alerts, push notifications, the cron check, or Home Screen install | `alerts.mdc` |
| Who can open `/admin`, or campaign links and their counts | `admin.mdc` |
| The Ask tab, its chat or voice input, or the AI's knowledge | `ask.mdc` |
| The Exchange tab or the USD/MXN rate | `exchange.mdc` |
| The check-in button, its location check, or check-in notes and photos | `check-in.mdc` |
| The /tramites page, its design, checklists, or the hero AI bar | `tramites.mdc` |
| App-wide UI visual restraint (headers, subheaders, no tacky eyebrow tags) | `design-patterns.mdc` |

Data moves one way. `getBorderWaitTimes()` normalizes `https://bwt.cbp.gov/api/waittimes`. The home page passes that snapshot into `WalletApp`. The client refetches `GET /api/wait-times` about once a minute. Search and the Mexico/Canada filter run on that snapshot in the browser. They do not call the API again.

`lib/ports.ts` and the `*-store.ts` modules are client-safe. Do not import `next/cache`, `next/headers`, or other server-only modules into them.

This repo uses Next.js 16 with `cacheComponents` enabled, and pnpm. Before using a Next.js API, read the matching guide in `node_modules/next/dist/docs/`.
