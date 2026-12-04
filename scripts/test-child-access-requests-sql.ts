// Disposable database only. No requests to the hosted app.
// npx deno run -A --no-lock --node-modules-dir=auto scripts/test-child-access-requests-sql.ts
import { PGlite } from "npm:@electric-sql/pglite@0.3.14";
import { strict as assert } from "node:assert";
const db = new PGlite();
const parent = "11111111-1111-4111-8111-111111111111";
const parent2 = "22222222-2222-4222-8222-222222222222";
const child = "33333333-3333-4333-8333-333333333333";
const stranger = "44444444-4444-4444-8444-444444444444";
const unlinked = "55555555-5555-4555-8555-555555555555";
try {
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
    CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY);
    CREATE TABLE public.parent_child_links(parent_id uuid, child_id uuid);`);
  await db.exec(
    await Deno.readTextFile(
      "supabase/migrations/20261204160000_child_access_requests.sql",
    ),
  );
  for (const id of [parent, parent2, child, stranger, unlinked])
    await db.query("INSERT INTO auth.users VALUES($1)", [id]);
  await db.query("INSERT INTO parent_child_links VALUES($1,$3),($2,$3)", [
    parent,
    parent2,
    child,
  ]);
  const request = async (actor: string, childId = child, section = "math") =>
    (
      await db.query<{ result: { status: string; ids: string[] } }>(
        "SELECT create_child_access_requests($1,$2,$3) AS result",
        [actor, childId, section],
      )
    ).rows[0].result;
  const first = await request(child);
  assert.equal(first.status, "saved");
  assert.equal(first.ids.length, 2);
  assert.equal(
    (await request(child, child, "english")).status,
    "already_requested",
  );
  assert.equal((await request(parent)).status, "already_requested");
  await db.exec("UPDATE child_access_requests SET status='dismissed'");
  assert.equal((await request(child)).status, "already_requested");
  assert.equal((await request(unlinked, unlinked)).status, "unlinked");
  await assert.rejects(request(stranger), /Not authorized/);
  await assert.rejects(request(parent2, unlinked), /Not authorized/);
  await assert.rejects(request(child, child, "made_up"), /Invalid section/);
  await db.exec(
    "UPDATE child_access_requests SET last_requested_at=now()-interval '25 hours'",
  );
  const next = await request(child, child, "english");
  assert.equal(next.status, "saved");
  assert.equal(next.ids.length, 2);
  assert.deepEqual(
    (
      await db.query<{ section: string; status: string }>(
        "SELECT section,status FROM child_access_requests",
      )
    ).rows,
    [
      { section: "english", status: "pending" },
      { section: "english", status: "pending" },
    ],
  );
  // Reapplying setup preserves existing requests.
  await db.exec(
    await Deno.readTextFile(
      "supabase/migrations/20261204160000_child_access_requests.sql",
    ),
  );
  assert.equal((await request(child)).status, "already_requested");
  await db.exec("SET ROLE authenticated");
  await assert.rejects(
    db.query("SELECT * FROM child_access_requests"),
    /permission denied/,
  );
  await assert.rejects(request(stranger), /permission denied/);
  await db.exec("RESET ROLE; SET ROLE anon");
  await assert.rejects(request(child), /permission denied/);
  console.log(
    "PASS: linked recipients, cross-family rejection, duplicate/dismissed cooldown, reminder, setup retry and role permissions",
  );
} finally {
  await db.close();
}
