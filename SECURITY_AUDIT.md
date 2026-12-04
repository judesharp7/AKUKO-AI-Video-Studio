# Security Audit

## Scope and summary

This is a read-only audit of the repository's authentication, API, database,
storage, webhook, and worker boundaries. The application currently uses a shared
local JSON store for API data; Supabase Auth and Postgres RLS are not the active
authorization boundary for those handlers.

- There are 25 API route files under `src/app/api`.
- No Next.js server actions (`"use server"`) or Trigger.dev task/configuration
  files were found.
- No middleware authenticates or protects application routes.
- API handlers use `getActiveUser()` from `src/lib/db/store.ts`, which selects a
  fixed demo user or first user; it does not authenticate the request.
- No admin role, admin route, or admin authorization boundary was found.
- `worker/index.js` exposes `/render` without authentication.
- No service-role key use was found in the application routes; a Supabase
  server client helper exists but is not used by them.

## API route inventory

All JSON-store access below is unauthenticated unless otherwise stated. The
primary store implementation is `src/lib/db/store.ts:33-34,235-267`.

### Authentication and account

| Route | Reads | Writes | Ownership/authentication |
|---|---|---|---|
| `POST /api/auth/signup` — `src/app/api/auth/signup/route.ts:6-64` | Email, name, password field, existing user records | User record, welcome-credit ledger entry, JSON store | No password verification or session. Password is accepted but discarded. Existing email lookup reveals account existence / returns account. |
| `GET /api/user` — `src/app/api/user/route.ts:4-9` | Active demo/first user and credit ledger | None | Fixed/demo user; no request authentication. |
| `POST /api/user` — `src/app/api/user/route.ts:11-32` | Client action, credits, plan, name | Credit balance and ledger, plan, name, timestamp | No authentication or payment verification; caller controls privileged account fields. |

### Projects and nested project data

| Route | Reads | Writes | Ownership/authentication |
|---|---|---|---|
| `GET /api/projects` — `src/app/api/projects/route.ts:13-23` | Projects and scene counts | None | Filters using fixed/demo user, not authenticated identity. |
| `POST /api/projects` — `src/app/api/projects/route.ts:25-61` | Zod-validated project metadata | Project and JSON store | Schema validation exists; ownership is assigned to fixed/demo user. |
| `GET /api/projects/[id]` — `src/app/api/projects/[id]/route.ts:4-13` | Project by ID and scene count | None | Existence check only; no owner check. |
| `PATCH /api/projects/[id]` — same file, `15-31` | Project ID and caller JSON | Arbitrary merged project fields | Existence check only; caller data can include owner-related fields. |
| `DELETE /api/projects/[id]` — same file, `33-43` | Project ID | Deletes project, scenes, scripts | No owner check. |
| `GET /api/projects/[id]/scenes` — `src/app/api/projects/[id]/scenes/route.ts:7-12` | Scenes by project ID | None | No owner check. |
| `POST /api/projects/[id]/scenes` — same file, `14-58` | Project and scene JSON | Adds/replaces project scenes | Project existence and duration checks only; no owner check. |
| `GET /api/projects/[id]/scripts` — `src/app/api/projects/[id]/scripts/route.ts:5-10` | Project script versions | None | No owner check. |
| `POST /api/projects/[id]/scripts` — same file, `12-35` | Story/script JSON | Creates script version | No project existence or owner check. |
| `GET /api/projects/[id]/subtitles` — `src/app/api/projects/[id]/subtitles/route.ts:7-12` | Project subtitle record | None | No owner check. |
| `POST /api/projects/[id]/subtitles` — same file, `14-43` | Project scenes or caller cues | Creates/updates subtitles | No owner check. |
| `GET /api/projects/[id]/timeline` — `src/app/api/projects/[id]/timeline/route.ts:6-88` | Project, timeline, scenes, media URLs | Creates initial timeline if absent | Project existence only; no owner check. |
| `POST /api/projects/[id]/timeline` — same file, `90-111` | Caller edit decision list | Adds timeline version | No project existence or owner check. |
| `POST /api/projects/[id]/generate-story` — `src/app/api/projects/[id]/generate-story/route.ts:6-34` | Project and caller idea | Script version and project state; sends prompt to provider | Project existence only; no owner check. Provider implementation is in `src/lib/providers/demo-provider.ts:180-194,218-225`. |
| `POST /api/projects/[id]/generate-script` — `src/app/api/projects/[id]/generate-script/route.ts:6-54` | Project story and locked characters | Script version and optionally scenes | Project existence only; no owner check. |
| `POST /api/projects/[id]/generate` — `src/app/api/projects/[id]/generate/route.ts:5-27` | Project and scenes | Scene/take results, credits, project status | No owner check. Workflow writes are in `src/lib/workflow/pipeline.ts:54-153`. |

### Characters and scenes

| Route | Reads | Writes | Ownership/authentication |
|---|---|---|---|
| `GET /api/characters` — `src/app/api/characters/route.ts:24-29` | Characters for fixed/demo user | None | Fixed/demo identity only. |
| `POST /api/characters` — same file, `31-75` | Zod-validated character metadata | Character | Validation only; owner is fixed/demo user. |
| `GET /api/characters/[id]` — `src/app/api/characters/[id]/route.ts:4-12` | Character by ID | None | Existence check only. |
| `PATCH /api/characters/[id]` — same file, `14-31` | Caller fields and lock state | Arbitrary character fields | Lock guard exists; no owner check. |
| `DELETE /api/characters/[id]` — same file, `33-38` | Character ID | Deletes character | No owner check. |
| `POST /api/characters/[id]/lock` — `src/app/api/characters/[id]/lock/route.ts:4-28` | Character and caller lock state | Lock state | Reference-count validation only; no owner check. |
| `POST /api/characters/[id]/generate` — `src/app/api/characters/[id]/generate/route.ts:6-34` | Character and image parameters | Reference images and asset IDs | Lock/count checks only; no owner check. Calls image provider. |
| `PATCH /api/scenes/[id]` — `src/app/api/scenes/[id]/route.ts:5-29` | Caller scene fields | Scene fields | Duration validation only; no owner check. |
| `DELETE /api/scenes/[id]` — same file, `31-36` | Scene ID | Deletes scene | No owner check. |
| `POST /api/scenes/reorder` — `src/app/api/scenes/reorder/route.ts:4-21` | Caller scene IDs | Scene positions | Non-empty array validation only; no owner/project check. |
| `POST /api/scenes/[id]/expand-prompt` — `src/app/api/scenes/[id]/expand-prompt/route.ts:6-28` | Scene and caller text | Visual and expanded prompts | Moderation exists at lines 15-18; no owner check. |
| `POST /api/scenes/[id]/generate` — `src/app/api/scenes/[id]/generate/route.ts:5-24` | Scene and neighboring project scenes | Generation results, take, voice asset, credits | Workflow has moderation/model/credit checks, but no authenticated owner check. Uses `runSceneGeneration`. |

### Storage, exports, webhooks, and health

| Route | Reads | Writes | Ownership/authentication |
|---|---|---|---|
| `POST /api/assets/upload-url` — `src/app/api/assets/upload-url/route.ts:5-16` | Filename/content type | Creates upload URL | Uses fixed/demo user ID. Storage code is `src/lib/storage/r2.ts:26-82`. |
| `GET /api/projects/[id]/export` — `src/app/api/projects/[id]/export/route.ts:6-10` | Export records | None | No owner check. |
| `POST /api/projects/[id]/export` — same file, `13-42` | Project, plan, timeline, scenes, resolution | Export record and project status | No owner check; plan/resolution influences output configuration. |
| `GET /api/projects/[id]/export/[exportId]/download` — `src/app/api/projects/[id]/export/[exportId]/download/route.ts:6-53` | Export, project name, remote video bytes | Streams video response | Checks export/project association and restricts remote host, but does not authenticate or verify project ownership. |
| `POST /api/webhooks/payment` — `src/app/api/webhooks/payment/route.ts:4-36` | Caller event ID, user ID, credits, gateway | Dedup key, credit ledger, balance | Presence checks only; no provider signature or transaction validation. Credits are caller-controlled. |
| `POST /api/webhooks/provider/[provider]` — `src/app/api/webhooks/provider/[provider]/route.ts:4-35` | Provider status/output URL and request/job ID | Dedup key and take status/output URL | No signature, job ownership, or trusted output-host validation. |
| `GET /api/health` — `src/app/api/health/route.ts:3-11` | Runtime timestamp | None | Public; returns service/version metadata only. |

## Server actions and asynchronous jobs

- No Next.js server actions were found under `src`.
- No Trigger.dev tasks or configuration were found.
- Generation/provider orchestration is synchronous in route handlers and
  `src/lib/workflow/pipeline.ts`; it accesses the local store and does not
  authenticate an independent job caller.

## FFmpeg worker

`worker/index.js`:

- `GET /health` (`6-12`): public health response; no application data.
- `POST /render` (`14-33`): reads caller-supplied project ID/resolution, does not
  authenticate or load/authorize a project, and currently only runs
  `ffmpeg -version`; no project data or storage is written.
- `DEPLOYMENT_PLAN.md:448-456` documents Cloud Run deployment with
  `--allow-unauthenticated`.

## Supabase database and RLS

`supabase/migrations/0001_initial_schema.sql` defines 15 tables: users,
projects, credit ledger, assets, characters, locations, scripts, scenes, takes,
voice lines, timelines, subtitles, exports, job runs, and provider calls.
RLS is enabled at lines 219-233. Policies appear at lines 236-264:

- Users: own-profile SELECT/UPDATE.
- Projects, assets, characters: ownership policies use direct `user_id`.
- Nested project data: ownership is derived through project/scene joins.
- Credit ledger: own-entry SELECT only.
- Job runs/provider calls: SELECT through project ownership.

Important limitations:

- Some `FOR ALL` policies have `USING` without explicit `WITH CHECK`.
- Exports are described as immutable but use a broad `FOR ALL` policy.
- Credit ledger has no user INSERT policy; jobs/provider calls have no
  INSERT/UPDATE policies.
- Most importantly, current application API handlers do not use Supabase for
  these operations, so database RLS does not protect the JSON-store paths.
- Auth profile synchronization is defined by `handle_new_user()` at lines
  260-306, but the application routes do not use Supabase Auth.

## Supabase Storage

`supabase/migrations/0002_supabase_storage.sql` creates `akuko-assets` as a
public bucket (lines 3-14), with a 500 MiB limit. It defines authenticated
owner-path policies for INSERT, UPDATE, and DELETE (lines 18-52), then grants
public SELECT for all bucket objects (lines 55-58). The public read policy
exposes all objects regardless of owner.

`src/lib/storage/r2.ts:49-69` creates Supabase signed upload URLs and public
object URLs. Its R2 branch (`29-46`) does not generate an AWS SigV4 signature;
it appends `X-Amz-Expires` to a URL and is not a valid secure signed-upload
implementation.

## Credentials, secrets, and admin

- The sign-in UI submits a password, but the signup handler discards it; no
  password hash or Supabase Auth credential flow is implemented.
- `src/lib/supabase/server.ts` provides a cookie Supabase client but is not
  used by API route handlers.
- No hardcoded provider/service-role secret was found in the audited code.
  `.env.example` contains placeholders; `.gitignore` ignores `.env*`.
- `supabase/.temp/` is untracked and should be reviewed/ignored as appropriate.
- No owner-only admin UI/API, admin role, MFA check, or admin audit log exists.

## Highest-priority remediation

1. Replace the demo account flow with Supabase Auth sessions and require
   verified identity on every protected endpoint.
2. Replace or isolate the shared JSON store and scope each read/write to the
   authenticated owner; return 404 for foreign records.
3. Remove client-controlled credit/plan changes; apply payments only after
   signature verification, provider validation, and idempotent event handling.
4. Verify provider webhook signatures and correlate callbacks with trusted jobs.
5. Make the storage bucket private; use owner-checked short-lived signed URLs.
6. Authenticate worker requests and authorize job/project inputs.
7. Tighten RLS policies and enforce immutable/privileged fields in the database.
8. Implement owner-only admin authorization, MFA/AAL2, and append-only action
   audit logging before adding administrative capabilities.
