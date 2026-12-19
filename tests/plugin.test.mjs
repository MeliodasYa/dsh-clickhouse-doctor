import assert from "node:assert/strict";
import test from "node:test";
import { apply as applyPlugin } from "../index.mjs";
import { generate } from "../server/generator.mjs";
import { scanText } from "../server/scanner.mjs";

test("scanner catches all 5 ClickHouse flaws", () => {
  const dirty = [
    "clickhouse.query('SELECT id FROM t WHERE u=' + uid);",
    "ALTER TABLE events DELETE WHERE id = 1;",
    "SELECT * FROM events FINAL;",
    "CREATE TABLE t (id UInt64) ENGINE = MergeTree() ORDER BY id;",
  ].join("\n");
  const rules = new Set(scanText(dirty, "ch.ts").map((f) => f.ruleId));
  assert.equal(rules.size, 5);
  assert.equal(scanText("SELECT id FROM events WHERE tenant_id = {t:String} LIMIT 50;\n", "ok.sql").length, 0);
});

test("generator validates identifier and emits MergeTree DDL with TTL", () => {
  assert.equal(generate({ input: "table=bad;drop" }).ok, false);
  const res = generate({ input: "table=events_log ttlDays=90 partitionBy=toYYYYMM(ts)" });
  assert.equal(res.ok, true);
  assert.equal(res.code.includes("TTL ts + INTERVAL 90 DAY DELETE"), true);
});

test("Cordis plugin owner gate works", async () => {
  const routes = []; const tools = new Map();
  applyPlugin({
    inject: (deps, fn) => {
      if (deps.includes("tools")) fn({ tools: { register: (t) => tools.set(t.name, t) } });
      if (deps.includes("webServer")) fn({ connection: { ownerId: "u1" }, webServer: { register: (r) => routes.push(r) } });
    },
  });
  let status = 0;
  const resMock = { headersSent: false, writeHead: (s) => { status = s; }, end: () => {} };
  await routes[0].handler({ method: "GET", url: "/dsh-clickhouse-doctor/api/state", headers: {} }, resMock, { principal: { kind: "guest" } });
  assert.equal(status, 403);
  await routes[0].handler({ method: "GET", url: "/dsh-clickhouse-doctor/api/state", headers: {} }, resMock, { principal: { kind: "owner" } });
  assert.equal(status, 200);
  assert.equal(tools.size, 2);
});
