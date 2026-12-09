# Math secure sessions — source audit

Base: `main` at `beb0ca1828534427b468a27cb82fdfb0a81cebb8`.
Branch: `feature/math-secure-sessions`.

## Existing exercise inventory

The four level components each define six exercise types (24 total). All question generation and answer comparison currently happen in the browser. The components call `useUserProgress().addStars` directly after local correctness checks.

| Level | Exercise type | Existing generation / answer shape | Existing reward |
|---|---|---|---|
| 1 | `count` | 1–5 count; numeric answer | 1 star + 1 ticket |
| 1 | `shapes` | target shape among 8 cards; shape ID | 1 star + 1 ticket |
| 1 | `sort` | click sizes in ascending order; ordered sequence | 1 star + 1 ticket |
| 1 | `compare` | two unequal fruit groups; `a` / `b` | 1 star + 1 ticket |
| 1 | `colors` | target among 4 colors; color label | 1 star + 1 ticket |
| 1 | `bigsmall` | choose big/small side; `left` / `right` | 1 star + 1 ticket |
| 2 | `abacus` | 1–10 beads; numeric answer | 1 star |
| 2 | `building` | addition/subtraction from 1–5 operands; numeric answer | 1 star |
| 2 | `3dshapes` | target among four solids; shape label | 1 star |
| 2 | `patterns` | ABABA sequence; emoji answer | 1 star |
| 2 | `neighbors` | number 1–9, asks next; numeric answer | 1 star |
| 2 | `comparenum` | two unequal numbers 1–10; `a` / `b` | 1 star |
| 3 | `count20` | 1–20 with tens/ones; numeric answer | 1 star + 1 ticket |
| 3 | `problems` | story addition/subtraction; numeric answer | 1 star + 1 ticket |
| 3 | `measurement` | choose item with max weight/length/height; emoji ID | 1 star + 1 ticket |
| 3 | `charts` | three fruit bars; leading fruit emoji | 1 star + 1 ticket |
| 3 | `doubles` | double a number; numeric answer | 1 star + 1 ticket |
| 3 | `missing` | missing addend; numeric answer | 1 star + 1 ticket |
| 4 | `count100` | 1–99 parity; `even` / `odd` | 1 star + 1 ticket |
| 4 | `multiplication` | factors 2–5; numeric answer | 1 star + 1 ticket |
| 4 | `puzzles` | arithmetic progression; numeric answer | 1 star + 1 ticket |
| 4 | `spatial` | choose matching mirrored emoji; emoji ID | 1 star + 1 ticket |
| 4 | `division` | exact division with factors 2–5; numeric answer | 1 star + 1 ticket |
| 4 | `addbig` | two-number addition (current UI); numeric answer | 1 star + 1 ticket |

## Important source-level discrepancies

- Level 1's `sort` is a multi-click ordered sequence, not a single scalar answer. Server payload must validate the complete sequence as one logical response or model each click as a step in the same session.
- Level 1 `colors` currently compares translated display names. The server contract should use stable IDs (e.g. `red`, `blue`) and let the client localize labels.
- Level 1 `bigsmall` has both a target (big vs small) and randomized side arrangement. The public payload must include the target intent and visual side arrangement, but not the correct side.
- Level 2 `comparenum` currently generates unequal values only; UI has no equal option despite the earlier proposed inventory claiming `equal`.
- Level 3 `missing` currently generates only `a + ? = c`, not the alternate `? + b = c`.
- Level 4 `spatial` currently renders the same emoji mirrored and asks the child to select that same emoji from options. It is not a true distinct projection dataset.
- Level 4 `addbig` currently renders addition only, despite the earlier report describing addition/subtraction.
- Level 3 `doubles` currently uses 1–9, not 1–5.
- Level 4 `puzzles` uses steps [1,2,2,3,5]; duplicate 2 is intentional in the current source but can be simplified only with an explicit product decision.
- Level 2 `patterns` chooses two random colors independently and can choose the same color, yielding a visually degenerate pattern.

## Current reward and progress behavior

- Level 1 calls `addStars(1, "math", true)`: 1 star and 1 ticket.
- Level 2 calls `addStars(1, "math")`: 1 star, no ticket.
- Levels 3 and 4 call `addStars(1, "math", true)`: 1 star and 1 ticket.
- `useUserProgress.ts` sends the requested star/ticket amount to the missing `apply_learning_reward` RPC for authenticated non-demo users. XP is currently increased by the same amount as stars in the demo-only local path; the hook's server-returned `experience` field is expected from the absent RPC.
- Existing achievement checking in `useUserProgress.ts` derives math counts from client-written `child_activity` rows. This cannot be used as trusted evidence for the new math achievements.
- The source currently ends each answer after one click; it does not implement a three-attempt retry loop. The new server session UI must intentionally change this behavior and keep the existing visual presentation/audio.

## Safe migration design decisions

- Store answer keys and session state only in `private`; expose only presentation payloads and opaque session IDs.
- Use stable canonical answer values, not localized strings or emoji labels where avoidable.
- Add an idempotent request ID and serialize answer submission with `SELECT ... FOR UPDATE`.
- Do not reveal the answer/explanation on an incorrect attempt while attempts remain. Return teaching feedback that does not disclose the key; reveal explanation only after success or terminal failure.
- Decide and enforce rewards once per session. Proposed safe default: one reward on a correct answer within the allowed attempts; one star + 10 XP; tickets only for levels 1, 3, 4 to preserve current behavior. A wrong attempt does not award rewards. This differs from the Safety School's first-try-only achievement-credit rule and must be tested explicitly.
- Achievement thresholds must count distinct server-confirmed completed sessions, not `child_activity` rows. Reward amounts and the existing Rocket unlock relation must be verified against the live schema before applying SQL.
- Never create a general client-callable reward RPC. Legacy lesson errors must be handled without optimistic persisted rewards.

## Not yet verified

- Live database column definitions, RLS/policies, achievement reward semantics, and the exact `user_progress` constraints.
- Existing math achievement rows and reward-item foreign-key behavior in the live project.
- Full English copy for server-authored prompts/options/explanations.
- Integration tests against a real Supabase database.

This document is an audit artifact only. No database changes, deployment, publishing, or APK build were performed.
