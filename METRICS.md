# Metrics

PointPal.app tracks usage, not people. The numbers exist to test the UX and UI: where hosts stall while setting up a table, whether guests make it from the shared link to a vote, and which features get used. They are never used for ad targeting. Personal data never goes in event names or event data.

Analytics run on self-hosted Umami at `analytics.fullybakedlabs.com` through `@fullybakedlabs/analytics`. All config lives in `src/utils/analytics.ts`. This file is the reference for what gets tagged and why. Add an event here before adding it to the code.

## What is tracked today

### Custom events

None. The code never calls `analytics.track()`. Every event in the funnels below is either a page view or proposed.

### Page views

Umami's tracker records a page view on load and on every client-side route change. `startAnalytics()` runs once in `src/index.tsx:9`.

| Path reported      | Route                                             |
| ------------------ | ------------------------------------------------- |
| `/`                | Login and landing page                            |
| `/dashboard`       | Table list and create form                        |
| `/table`           | Any `/table/:userId/:tableId` (ids scrubbed)      |
| `/settings`        | Settings and Jira connection                      |
| `/settings/jira/callback` | Jira OAuth return (query string dropped)   |
| `/about`, `/terms`, `/privacy` | Static pages                          |

### Settings and URL scrubbing

| Setting           | Value                         | Where                           |
| ----------------- | ----------------------------- | ------------------------------- |
| `enabled`         | Production builds only        | `src/utils/analytics.ts:10`     |
| `domains`         | `pointpal.app`                | `src/utils/analytics.ts:9`      |
| `data-exclude-search` | `true` (no query strings) | `src/utils/analytics.ts:52`     |
| `data-exclude-hash`   | `true` (no hashes)        | `src/utils/analytics.ts:53`     |
| `data-before-send`    | `scrubPayload`            | `src/utils/analytics.ts:41-57`  |
| Do Not Track      | Not set                       | -                               |

Table URLs carry the owner's Firebase user id and the table id. `cleanPath` (`src/utils/analytics.ts:17`) rewrites every `/table/...` path to `/table` before Umami sends it, matching case-insensitively and after URL-decoding, the same way React Router matches. `cleanUrl` applies this to both the page URL and the referrer, drops query and hash on same-origin URLs, and keeps only origin and path for other origins. The Jira callback's `code` and `state` parameters never leave the browser. Tests are in `src/utils/analytics.test.ts`.

Known limits:

- Do Not Track is not honored. The analytics package does not set Umami's `data-do-not-track`. Adding it is a one-attribute change in `tagUmamiScript` if wanted.
- `domains` only lists `pointpal.app`. Traffic on any other host that still serves the app (for example an old `pointwith.me` domain) is not recorded.

## Funnels

Umami ties a funnel to one browser session. The host and the guests are on different devices, so "host shares, guests join" cannot be one funnel. It is split into a host funnel and a guest funnel, and the guest funnel starts at the shared link.

### 1. Host sets up a table

Does a new visitor get from the landing page to a table with something to point?

| Step                    | Measured by                         | Status   |
| ----------------------- | ----------------------------------- | -------- |
| Lands on the site       | page view `/`                       | Exists   |
| Signs in                | `user_signed_in`                    | Proposed |
| Reaches the dashboard   | page view `/dashboard`              | Exists   |
| Creates a table         | `table_created`                     | Proposed |
| Opens the table         | page view `/table`                  | Exists   |
| Adds a first issue      | `issue_created` or `jira_issues_imported` | Proposed |

### 2. Guest joins from a shared link

Does someone who opens a shared table link end up voting?

| Step                         | Measured by                      | Status   |
| ---------------------------- | -------------------------------- | -------- |
| Opens the shared link        | page view `/table`               | Exists   |
| Sent to sign in (signed out) | page view `/` after `/table`     | Exists   |
| Signs in                     | `user_signed_in`                 | Proposed |
| Picks a role                 | `table_joined`                   | Proposed |
| Casts a vote                 | `vote_cast`                      | Proposed |

Signed-out guests are redirected to `/` and sent back to the table after signing in (`src/containers/withAuthentication.tsx:22`, `src/components/Login/index.tsx:14`). A drop between `/` and `user_signed_in` points at the guest sign-in form.

### 3. Pointing round

Once a table is in use, do rounds finish with a score?

| Step              | Measured by        | Status   |
| ----------------- | ------------------ | -------- |
| Votes come in     | `vote_cast`        | Proposed |
| Votes revealed    | `votes_revealed`   | Proposed |
| Final score set   | `score_set`        | Proposed |

Compare counts rather than per-session order here, since votes come from guests and the reveal and score come from the host.

### 4. Jira round trip

Is the Jira integration used end to end, or do people connect and stop?

| Step                     | Measured by              | Status   |
| ------------------------ | ------------------------ | -------- |
| Opens settings           | page view `/settings`    | Exists   |
| Connects Jira            | `jira_connected`         | Proposed |
| Imports issues           | `jira_issues_imported`   | Proposed |
| Sends points back        | `jira_points_synced`     | Proposed |

## Proposed events

Names are snake_case `object_action`. Data values are fixed enums, booleans, or counts. Nothing typed by a user goes in.

| Event                  | Fire when                                                                                      | Data                                     | Why                                   |
| ---------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------- |
| `user_signed_in`       | Sign-in succeeds: guest form (`src/components/AnonymousLogin/index.tsx:26`) or a provider button (`src/components/SocialButtonList/index.tsx:47`) | `method`: `guest`, `google`, `github`, ... | Funnels 1 and 2; guest vs provider split |
| `table_created`        | A table is written: `createPokerTable` (`src/components/Dashboard/index.tsx:50`) or Jira import on the dashboard (`:121`) | `source`: `manual`, `jira`               | Funnel 1                              |
| `issue_created`        | An issue is added by hand on a table (`src/components/PokerTable/index.tsx:234`)              | none                                     | Funnel 1                              |
| `jira_issues_imported` | Jira import finishes, on the dashboard or a table (`src/components/PokerTable/index.tsx:256`) | `where`: `dashboard`, `table`; `count`   | Funnels 1 and 4                       |
| `table_joined`         | A non-owner picks a role in the role modal (`src/components/PokerTable/index.tsx:210`)        | `role`: `voter`, `spectator`             | Funnel 2                              |
| `vote_cast`            | A vote is saved and is not a clear (`src/components/Issue/index.tsx:236`)                     | `abstain`: boolean                       | Funnels 2 and 3                       |
| `votes_revealed`       | Votes go from hidden to shown: Show Votes (`src/components/Issue/Controls.tsx:32`) or timer auto-reveal (`src/components/Issue/index.tsx:300`) | `trigger`: `manual`, `timer`             | Funnel 3; is the timer used           |
| `score_set`            | The host sets a final score (`src/components/Issue/Controls.tsx:54`)                          | none                                     | Funnel 3                              |
| `jira_connected`       | The OAuth callback succeeds (`src/components/Settings/JiraCallback.tsx:33`)                    | none                                     | Funnel 4                              |
| `jira_points_synced`   | Points are pushed to Jira, single or batch (`src/components/PokerTable/index.tsx:287`, `:341`) | `mode`: `single`, `batch`; `count`       | Funnel 4                              |

Fire `table_joined` only on the first role pick, not on role toggles or when a saved role is reused. Fire `vote_cast` once per saved vote, not on the optimistic UI update.

## Never collect

- Table ids, issue ids, or Firebase user ids, in event data or in URLs
- Table names, issue titles, Jira keys, Jira project names, or any other text a user types
- Display names, including the name typed on the guest form
- Email addresses or anything from a sign-in provider profile
- Vote values or final scores tied to a person, an issue, or a table
- Jira OAuth codes, state values, tokens, or site URLs
- IP addresses or anything that fingerprints a device beyond Umami's defaults

## Checking that an event lands

1. Production only. `enabled` is off outside production builds and `domains` limits recording to `pointpal.app`, so localhost and Netlify deploy previews record nothing. Check on the live site.
2. Trigger the action on `pointpal.app`.
3. In the browser's network tab, look for a request to `analytics.fullybakedlabs.com/api/send` and confirm its payload: the event name, the expected data, and a `url` of `/table` (never a full table path).
4. In Umami, open the PointPal website and check the Events tab. New events show within a few seconds. Event data fields show under the event.
5. Content blockers often block the tracker. Test in a browser profile without them.
