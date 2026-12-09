# Math Phase C — source audit and server contract

Branch: `feature/math-secure-sessions-phase-c`
Base: `main` at `beb0ca1828534427b468a27cb82fdfb0a81cebb8`

## Safety boundary

- This is an isolated implementation branch.
- No Lovable Cloud SQL has been run and no deployment/publication has been performed.
- Do not apply the pending `20261209090000_atomic_learning_rewards.sql`; it accepts client-selected reward amounts and achievement IDs.
- Do not change home, pet, ticket-consumption, Paddle, Lava.top, or other unrelated reward flows.
- `child_activity` remains client telemetry, never proof of a reward.

## Source files inspected

- `src/components/math/Level1Exercises.tsx`
- `src/components/math/Level2Exercises.tsx`
- `src/components/math/Level3Exercises.tsx`
- `src/components/math/Level4Exercises.tsx`
- `src/hooks/useUserProgress.ts`
- `supabase/migrations/20251123060724_f1eddc74-e88c-447a-809e-37f374d72cad.sql`
- `supabase/migrations/20261209090000_atomic_learning_rewards.sql`

All four level components generate their questions/options in the browser with `Math.random()`, retain answer keys in React data/state, compare answers locally, and call `addStars` on local success. Wrong-answer UI currently reveals the correct answer in a toast. There is no three-attempt state machine or server-issued question/session ID in these components.

## Exercise family inventory (source-confirmed names and actual behavior)

The following list records what the code actually does, rather than assuming the supplied report is exact.

### Level 1 — `Level1Exercises.tsx`

| Type | Current source behavior | Important detail |
|---|---|---|
| `count` | Random count 1–5; buttons 1–5 | +1 star and +1 ticket locally |
| `shapes` | Target among circle/square/triangle/star; 8 repeated cards | Correct shape is local state |
| `sort` | Three sizes 1/2/3; child taps in ascending order | Multi-action answer; wrong tap resets sequence |
| `compare` | Two unequal random groups 1–5; choose a/b | Correct side is local |
| `colors` | Target among six colors; four choices | Color names are localized strings, not stable IDs |
| `bigsmall` | Random emoji, ask big/small, random side | Correct side derived locally |

### Level 2 — `Level2Exercises.tsx`

| Type | Current source behavior | Important detail |
|---|---|---|
| `abacus` | Random bead count 1–10; buttons 1–10 | One numeric answer |
| `building` | Random addition or non-negative subtraction from values 1–5 | Buttons are 1–10; answer computed locally |
| `3dshapes` | Cube/sphere/pyramid/cylinder; four shuffled choices | Prompt currently displays localized target name |
| `patterns` | Alternating A/B sequence; choose next emoji | The current palette generation may choose A=B, producing a visually ambiguous sequence |
| `neighbors` | Random N from 1–9; answer N+1 | Source range differs from supplied report (which said 2–9) |
| `comparenum` | Two distinct values 1–10; choose a/b | Source has no “equal” option; only two unequal numbers |

### Level 3 — `Level3Exercises.tsx`

Six exercise families are declared: `count20`, `problems`, `measurement`, `charts`, `doubles`, `missing`. Their exact question payloads/options must be ported from the source before SQL generation; do not rely on the earlier summary as an executable specification. The source currently owns the generated values and expected answers in React.

### Level 4 — `Level4Exercises.tsx`

Six exercise families are declared: `count100`, `multiplication`, `puzzles`, `spatial`, `division`, `addbig`.

Source discrepancies against the supplied audit:
- `count100` generates a number 1–99 and asks even/odd; it is not simply a count-to-100 response.
- `spatial` currently displays an emoji and its identical mirrored rendering, then offers emoji choices; it is not a full projection/shape-rotation puzzle.
- `addbig` currently generates addition only, with a first addend in selected tens and a second addend constrained so the sum stays at or below 100; it does not implement subtraction in this file.
- Multiplication, progression, and division answers are computed locally.

## Current reward behavior

- Level 1 `count`, Level 3 and Level 4 call `addStars(1, "math", true)` (one star and one ticket).
- Level 1 other exercise families and all Level 2 exercise families call `addStars(1, "math")` (one star, no ticket).
- The exercise components increment local score and log client activity on local correctness.
- `useUserProgress.ts` calls `apply_learning_reward(_amount, _tickets)` for authenticated users. The matching migration in the repository is not a safe deployment candidate: it accepts caller-selected amounts (up to 100) and ticket counts. The user reports that this RPC is absent in the live database.
- `checkAchievements` derives achievement counts from client-writable `child_activity`; that path is not authoritative and must not be used to award math achievements.

## Confirmed base schema facts

The initial migration defines:
- `public.user_progress`: `user_id`, `stars`, `level`, `experience`, `daily_streak`, `last_activity_date`, timestamps. `game_tickets` is added by a later migration and is referenced by current application code.
- `public.achievements`: `id`, `title`, `description`, `category`, `icon`, `reward_stars`, `requirement_type`, `requirement_value`.
- `public.user_achievements`: unique `(user_id, achievement_id)`.
- Existing client policies historically allow own-row writes on progress and own achievement insertion. They are not changed in this phase until all legitimate writers have been audited.

## Server contract to implement

The implementation must keep every session row and expected answer in the inaccessible `private` schema. Clients receive only a safe display payload and opaque session UUID.

### `start_math_question(p_level int, p_exercise_type text, p_locale text)`

- Derive user identity only from `auth.uid()`.
- Validate level/type against a fixed server allowlist (exactly the six families for that level).
- Generate all random inputs and distractors server-side; use stable machine answer IDs (not localized labels or emoji text) for answer comparison.
- Persist the canonical answer, generated payload/version, owner, attempts, status, expiry, and fixed reward policy in private tables.
- Return session ID plus display payload/options; never return expected answer or answer-bearing metadata.
- Use one active session per user/exercise family or explicitly resume a still-active session. Do not silently replace an active session.

### `submit_math_answer(p_session_id uuid, p_answer jsonb, p_request_id uuid)`

- Verify authenticated ownership and session expiry.
- Lock the session row `FOR UPDATE`.
- Persist each attempt with a unique `(session_id, request_id)`; exact retries return the original result.
- Enforce max 3 attempts server-side. Wrong answers do not reveal the expected answer while attempts remain. On terminal completion, return child-friendly explanation/hint.
- On a correct answer, update a unique canonical successful-solution row and apply the server-owned reward exactly once. Client never submits reward values, XP, ticket counts, correctness, or achievement eligibility.
- Return safe status, attempts remaining, reward actually granted, and updated progress.
- Repeated/concurrent submissions must not double-credit.

### Reward and achievement policy requiring final code/data reconciliation

Existing code clearly shows a one-star reward per locally correct exercise, and tickets for Level 1, 3, and 4. The user-provided plan proposes +10 XP per correct answer and achievement thresholds 1/10/50 with reward stars 5/10/25, plus a free Rocket home item linked to the 50-answer achievement. Before encoding this in SQL, reconcile the live reward rows and item schema, and explicitly decide whether a correct answer on attempt 2 or 3 receives the ordinary lesson reward. Do not silently assume Safety School's first-try-only achievement rule applies to Math. The canonical solution count must be unique per generated session or per exercise family according to the final product decision; repeated requests cannot inflate it.

### Achievement and Rocket

- Achievement IDs supplied for audit: “Первые шаги” `4f1239ae-0eb1-4dfd-9cef-2b7ab2fb027b`, “Счетовод” `f19da8fb-ff0e-4058-a6d8-247907559597`, “Математик” `1bdadf71-bc6a-4c66-a9b0-12442aa3474a`.
- Rocket item ID supplied for audit: `b991aedc-48c9-4b13-a216-cecffd5f4811`.
- These live row values and the `unlock_achievement_id` field were reported by the user but were not independently verified from the current repository migrations in this pass. Confirm exact item table/columns and live rows before writing achievement/item SQL.
- The existing `claim_reward_item` flow must remain the way the child claims an unlocked item. Math completion should only establish the achievement/unlock; it must not bypass item claiming.

## Next implementation gates

1. Complete line-by-line review of Level 3/4 generation and render payloads; define stable answer IDs for all 24 families.
2. Inspect actual item/home schema and all reward migrations; reconcile the achievement/Rocket records.
3. Decide Math retry reward semantics (correct on attempts 1, 2, or 3) and whether 50 means 50 unique generated questions or 50 successful sessions.
4. Only then write the executable SQL migration and SQL tests. Do not deploy it from this branch.
5. Add the typed client module and migrate one level at a time while preserving layout, animation, and audio.
6. Remove or safely gate the legacy `apply_learning_reward` call only after each affected caller is migrated. Do not fabricate persistent or local star balances for authenticated users.
