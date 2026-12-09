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
