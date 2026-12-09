# Secure learning rewards — implementation inventory

Branch: `feature/secure-learning-sessions`

## Scope and safety boundaries

- This branch is isolated from `main`.
- Do not apply migrations to Lovable Cloud or publish from this work.
- Do not change the existing virtual-home purchase, pet, feeding, ticket-consumption, Paddle, or Lava.top flows.
- The migration `20261209090000_atomic_learning_rewards.sql` is not approved for deployment and must not be applied.

## Current frontend findings

The current learning content is client-owned. React components hold or generate the answer key and decide whether an answer is correct. The browser then calls the reward hook. Client-written `child_activity` rows are telemetry, not trusted proof.

### Safety school

- Source of questions: `src/lib/safetyCurriculum.ts`.
- Three blocks: `traffic`, `home`, `emergency`.
- Each question has an ID, prompt, two options, `correctIndex`, and explanation.
- `src/pages/SafetyPage.tsx` checks `index === question.correctIndex` locally.
- On completion it writes activity events and currently grants “Юный инспектор” using a direct `user_achievements.upsert`.
- The direct achievement grant must be removed when the server-side verified achievement flow is ready.

### Mathematics

- Sources: `src/components/math/Level1Exercises.tsx` through `Level4Exercises.tsx`.
- Exercises are mixed formats, not a single static multiple-choice bank.
- Levels 1–4 contain 24 exercise families in total (6 per level).
- Many questions are generated at runtime using `Math.random()`; examples include counting, comparisons, arithmetic, patterns, measurement, charts, multiplication, division, and spatial recognition.
- Some rounds are multi-step (e.g. sorting) and need an explicit server-verifiable answer contract rather than treating a client “correct” boolean as proof.

### Alphabet

- Source: `src/pages/AlphabetPage.tsx`.
- Uses a fixed Russian alphabet dataset plus client-generated quiz options and random letter/syllable exercises.
- Correctness is checked locally in multiple child components.
- Rewards are awarded from more than one interaction path; all such paths must be migrated consistently.

### Reading

- Source: `src/pages/ReadingPage.tsx`.
- Uses level/item-based reading content and builds rounds locally.
- Has retry/feedback state, local session persistence, learned-item tracking, and a first-try bonus.
- The server contract must represent the actual item/round and distinguish first-attempt success from later retries; it must not trust a client-provided bonus amount.

### World around us

- Source: `src/pages/WorldPage.tsx`.
- Topic/item dataset is held in the frontend.
- Quiz options are shuffled/generated in the browser.
- The selected item is compared locally with the expected item.
- Server content must preserve topic labels, bilingual prompts, and existing visual assets.

### Intellect / brain games

- Source: `src/pages/IntellectPage.tsx`.
- Four game modes: odd-one-out, sequence, memory pairs, and counting.
- Sequence and odd-one-out use client-side puzzle arrays; memory and counting generate rounds locally.
- Some games have multi-action completion semantics (memory pairs), so a generic one-answer-per-question endpoint is not sufficient without defining a server-side round/session state machine.

## Reward and activity hooks

- `src/hooks/useUserProgress.ts` reads `user_progress` for display.
- For authenticated users, `addStars` currently calls the pending RPC `apply_learning_reward`; `addGameTickets` calls `add_game_tickets`.
- `checkAchievements` currently derives count requirements from client-writable `child_activity` and calls `claim_achievement_reward`.
- `src/hooks/useActivityTracker.ts` writes client activity through `logChildActivity`. Those records must remain analytics/telemetry only and must not be used as authoritative proof for rewards.
- Demo-mode progress is local and should remain a separate explicitly non-persistent path.

## Important security design corrections

1. Do not store a plain SHA-256 hash of a small answer space as the only secret. It is vulnerable to offline guessing. Keep answer keys in a table inaccessible to client roles and compare them only inside a tightly scoped server function.
2. Do not let the client submit `correct`, reward amounts, XP, ticket amounts, answer keys, or achievement eligibility.
3. Use a per-session state machine and row locking. Model retries explicitly; a wrong attempt should not accidentally grant or permanently consume a lesson unless that is the intended product rule.
4. Enforce idempotency at the database level with unique constraints/attempt identifiers, not only client-side disabled buttons.
5. Use a fixed server-side reward policy by section/lesson/activity. Preserve the existing product rules only after confirming them from code and data.
6. Treat `child_activity` as untrusted client telemetry. Record verified outcomes separately or mark them with a server-owned provenance field that clients cannot set.
7. Avoid `ON DELETE CASCADE` from the question bank to historical sessions. Retire questions with an active flag/version; preserve audit history.
8. A server session is only meaningful if the server controls the question and expected answer. Existing client-generated random questions cannot be securely verified by a server that never saw their generation seed or source data.

## Recommended implementation sequence

### Phase A — schema and contract only

- Inventory actual table definitions, constraints, achievement requirement values, and all reward call sites.
- Define a server-owned question bank with versioned question payloads and private answer data.
- Define lesson sessions and answer attempts with ownership, expiry, attempt policy, and idempotency.
- Define reward policy in server-owned data, never in request arguments.
- Add SQL tests for unauthorized calls, forged answers, replay, concurrent submissions, expired sessions, and duplicate achievements.

### Phase B — pilot one self-contained curriculum

- Start with Safety School because its three blocks have a finite, explicit curriculum in `safetyCurriculum.ts`.
- Move the “Юный инспектор” grant to the verified server-side achievement procedure.
- Preserve the current UI feedback and audio locally, but make persisted reward state depend on the server response.
- Do not migrate every section at once.

### Phase C — migrate other sections by their actual interaction model

- Math: separate contract per exercise family, including multi-step sort/sequence activities.
- Alphabet: fixed letter bank and generated option sets derived from server-issued question payloads.
- Reading: server-issued round/item IDs and first-attempt semantics.
- World: server-issued topic/item questions preserving bilingual display content.
- Intellect: distinct state machines for odd-one-out, sequence, memory-pairs, and count modes.

### Phase D — close direct table writes

Only after every legitimate writer is migrated and verified:
- Revoke client INSERT/UPDATE on `user_progress`; retain the required SELECT policy.
- Revoke client INSERT on `user_achievements`; retain SELECT.
- Audit all other direct writers before applying the RLS change.

## Known gaps requiring live schema confirmation

The SQL output previously shared included function definitions, but not the complete table columns, achievement rows/requirement semantics, grants, or all policies. Do not write a production migration until those exact definitions are captured from the Lovable Cloud project.


## Lovable read-only audit — 2026-12-09

The user supplied a Lovable technical report. It states that no code, database, settings, migration, or publication changes were made during that audit.

### Reported live database facts (not independently queried by this GitHub review)

- `user_progress`: columns include `user_id`, `stars`, `level`, `experience`, `daily_streak`, `game_tickets`, activity dates; reported client policies allow own-row INSERT/UPDATE/SELECT.
- `user_achievements`: unique pair `(user_id, achievement_id)`; reported client INSERT and SELECT policies allow a user to insert their own achievement row.
- `achievements`: 13 rows; `requirement_type` is `count` or `streak`. “Юный инспектор” ID is `eeb315e1-c8c1-4eb9-973d-91201c8b5e6a`, category `safety`, count requirement 3, reward 0.
- `child_activity` accepts client INSERT and therefore remains untrusted telemetry.
- Reported existing home/pet/ticket operations use SECURITY DEFINER RPCs and should remain unchanged.
- Report says no lesson-specific Edge Function currently exists; its listed existing RPCs include home/pet/ticket procedures.
- Report says the only frontend direct write to `user_achievements` is the safety achievement upsert in `SafetyPage.tsx`, and no frontend direct write to `user_progress` remains.

These are audit-reported facts and must be re-confirmed against the actual Lovable Cloud project before production SQL is approved.

### Exact Safety curriculum confirmed from the branch source

The branch source `src/lib/safetyCurriculum.ts` contains 3 blocks and 12 fixed questions, four per block:

- `traffic`: `traffic-light`, `zebra`, `ball`, `reflector`.
- `home`: `socket`, `hot-kettle`, `sharp`, `chemicals`.
- `emergency`: `stranger`, `lost`, `fire`, `numbers`.

Each question contains a Russian prompt, exactly two options, a `correctIndex` (0 or 1), and an explanation. English display text is currently held separately in `SafetyPage.tsx` in `safetyEnglish`.

The current `SafetyPage.tsx` performs correctness checks locally using `index === question.correctIndex`, logs `answer_correct` / `answer_wrong` to `child_activity`, and at the end of a block logs `lesson_completed` and `safety_block_completed`. It then reads client-writable `child_activity` to infer completed blocks and directly upserts “Юный инспектор”. This is not a trustworthy completion or achievement path.

### Required corrections before writing the SQL migration

1. **Do not expose expected answers through session SELECT.** The proposed design that stores `expected_answer` in `lesson_sessions` while granting users SELECT on their own sessions leaks the answer key. Either keep all session rows private and expose safe status through RPC, or separate private answer/session secrets into a table with no client privileges. Prefer RPC-only session status for the pilot.
2. **Do not award the achievement after one completed question per block.** Each of the three blocks has four questions. Server-side block completion must require all four distinct question IDs in that block to have verified successful outcomes (or an equally strict server-owned block-completion record). The final achievement requires all 12 question IDs across all three blocks. Repeated sessions for the same question must not inflate counts.
3. **Clarify retry semantics.** The three-attempt counter belongs to an individual question attempt/session, not to the whole block. A wrong answer keeps the same question session active until the limit; after the limit, that question session fails. Product behavior for restarting a failed question must be explicit and server-limited so repeated restarts cannot bypass controls or inflate completion.
4. **Persist each verified question outcome exactly once.** Use a unique key such as `(user_id, question_id)` for the canonical successful completion record, while retaining separate immutable attempt/session history. Concurrent submissions must lock the session row and cannot double-award or double-complete.
5. **Keep question-bank history.** Retire questions with `is_active = false` or versioning. Do not cascade-delete question rows referenced by session history; use RESTRICT or nullable reference plus a retained question/version snapshot.
6. **Do not close RLS writes in the pilot migration.** First replace the direct upsert in `SafetyPage.tsx` with `claim_verified_achievement`, ship/test that client change, and audit every other legitimate writer. Only then prepare a separate RLS-hardening migration.
7. **Do not use client activity as evidence.** `child_activity` can remain for analytics, but verified safety progress must come only from server-owned session/answer records.
8. **Do not apply the pending `20261209090000_atomic_learning_rewards.sql`.** Its reward RPCs accept client-selected reward amounts / achievement claims and are not a secure replacement.

### Proposed safe pilot contract (design, not yet implemented)

- `start_safety_question(p_block_id text, p_question_id text)`: validates the fixed server-owned question catalog, verifies the block/question relationship, creates or resumes an eligible question session, and returns only prompt/options/explanation/display metadata plus opaque session ID. It never returns the answer key.
- `submit_safety_answer(p_session_id uuid, p_option_index integer)`: locks the caller-owned active session; increments attempts; compares against the private server answer; returns retry/remaining-attempt information; on success records one canonical verified question completion. No client-supplied reward amount or correctness flag.
- `get_safety_progress()`: returns safe per-block progress counts and completion booleans without exposing answer data.
- `claim_young_inspector()`: checks server-owned successful completions for all 12 unique question IDs (four in each of `traffic`, `home`, `emergency`), inserts the existing achievement ID idempotently, and returns whether it was newly/previously unlocked.
- The safety pilot currently has no per-question star reward in its UI; do not introduce a new star/ticket reward without a separately confirmed product requirement.

This contract deliberately narrows the first pilot to Safety School. It does not migrate Math, Alphabet, Reading, World, Intellect, or English.


## Approved product behavior — Safety School retry policy

Decision: use **Option A, learning retry with first-attempt-only achievement credit**.

- Each question session allows up to 3 answer attempts.
- After a wrong answer, the UI gives the existing explanation/feedback and allows another attempt. No cooldown or child-facing lockout.
- A correct answer on attempt 1 creates the canonical verified completion eligible for “Юный инспектор”.
- A correct answer on attempt 2 or 3 completes the practice session for learning, but is marked `completed_with_errors` (or equivalent immutable outcome) and does **not** create first-try achievement credit.
- After three wrong attempts, the practice session is closed as failed. The question remains available for another learning pass; restarting it must not erase prior attempt history or create achievement credit by itself.
- A question that was not credited on the first attempt must be presented again in a later practice pass. Only a fresh server-issued session answered correctly on its first attempt can create its unique achievement-credit record.
- Do not force the child to replay the entire block after one mistake. Continue the block, then return missed questions in a review pass. The UI can preserve encouraging feedback and audio.
- “Юный инспектор” is awarded only after all 12 unique Safety question IDs have first-attempt verified credit (4 traffic + 4 home + 4 emergency). Repeated sessions cannot inflate the count.
- Keep immutable session/attempt history and a unique canonical credit constraint on `(user_id, question_id)`. A previously credited question stays credited; a later retry cannot award it again.
- No cooldowns, punitive star deductions, or new star/ticket rewards are introduced by this pilot.

This policy supersedes the unresolved retry question in the earlier inventory. The SQL and frontend implementation must follow this behavior exactly.


## Lovable Cloud schema confirmation — 2026-12-09

The user ran read-only information_schema and pg_constraint queries in the target Lovable Cloud project and supplied the complete results.

### Confirmed columns

- `public.achievements`: `id uuid NOT NULL DEFAULT gen_random_uuid()` (primary key), `title text NOT NULL`, `description text NOT NULL`, `category text NOT NULL`, `icon text NOT NULL`, `reward_stars integer NOT NULL DEFAULT 0`, `requirement_type text NOT NULL`, `requirement_value integer NOT NULL`, `created_at timestamptz NULL DEFAULT now()`.
- `public.profiles`: `id uuid NOT NULL`, `email text NULL`, `first_name text NULL`, `created_at timestamptz NULL DEFAULT now()`, `updated_at timestamptz NULL DEFAULT now()`, `role user_role NULL DEFAULT 'parent'`, `avatar_url text NULL`.
- `public.user_achievements`: `id uuid NOT NULL DEFAULT gen_random_uuid()`, `user_id uuid NOT NULL`, `achievement_id uuid NOT NULL`, `unlocked_at timestamptz NULL DEFAULT now()`.

### Confirmed constraints

- `profiles.id` references `auth.users(id)` with `ON DELETE CASCADE`.
- `user_achievements.user_id` references `profiles(id)` with `ON DELETE CASCADE`.
- `user_achievements.achievement_id` references `achievements(id)` with `ON DELETE CASCADE`.
- `user_achievements` has primary key `id` and unique constraint `(user_id, achievement_id)`.
- `achievements` and `profiles` each have primary key `id`.

This confirms the achievement insertion target and account relationship. It does not prove lesson completion. The unique pair can support idempotent achievement insertion only after server-side verification of all 12 question credits.

### Still not confirmed by these queries

- Exact live rows and semantics for the 13 achievements (the “Юный инспектор” ID/category/count/reward above remain from the earlier Lovable report, not these schema queries).
- Current function definitions and grants in the live database.
- Whether the intended private schema and RPC privileges are configured as expected.
- All legitimate application writers and whether the current app version still calls the pending reward RPCs.

Do not deploy or apply any migration based only on this schema inventory.


## Live achievement and function query results — 2026-12-09

The user supplied a separate live query result for the achievement row:

- `id`: `eeb315e1-c8c1-4eb9-973d-91201c8b5e6a`
- `title`: `Юный инспектор`
- `category`: `safety`
- `requirement_type`: `count`
- `requirement_value`: `3`
- `reward_stars`: `0`

The achievement row is confirmed in the target database. Its existing count=3 requirement is not sufficient for the secure pilot: the server procedure must enforce all 12 distinct first-attempt question credits.

The user's live function-definition query returned only:
- `public.get_children_with_progress(p_parent_id uuid)`, SQL, STABLE, SECURITY DEFINER, search_path `public`. It joins `parent_child_links`, `profiles`, and `user_progress`, and filters `pcl.parent_id = p_parent_id AND auth.uid() = p_parent_id`.
- No live functions matching the queried achievement/progress/safety/learning name patterns were returned besides this function.

The user's earlier routine-privileges query returned EXECUTE for `public.get_children_with_progress` to `authenticated`, `postgres`, and `service_role`.

No evidence from these queries shows a deployed safety-specific RPC or learning reward RPC. Do not assume the client can call any proposed safety RPC until the migration is applied and the RPC grants are installed. The pending unsafe reward migration remains explicitly excluded.
