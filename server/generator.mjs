function parseKv(input) {
  const out = {};
  for (const part of String(input || "").trim().split(/\s+/)) {
    const idx = part.indexOf("=");
    if (idx > 0) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}

export function generate({ input = "table=events_log ttlDays=90 partitionBy=toYYYYMM(ts)" } = {}) {
  const kv = parseKv(input);
  const table = kv.table || "events_log";
  const ttlDays = Number(kv.ttlDays || 90);
  const partitionBy = kv.partitionBy || "toYYYYMM(ts)";
  if (!/^[a-zA-Z_][a-zA-Z0-9_.]*$/.test(table) || !Number.isInteger(ttlDays) || ttlDays < 1 || ttlDays > 3650) {
    return { ok: false, error: "table must be a valid SQL identifier and ttlDays must be 1..3650." };
  }
  const lines = [
    "CREATE TABLE IF NOT EXISTS " + table + " (",
    "  tenant_id LowCardinality(String),",
    "  event_type LowCardinality(String),",
    "  ts DateTime64(3, 'UTC'),",
    "  payload String",
    ") ENGINE = MergeTree()",
    "PARTITION BY " + partitionBy,
    "ORDER BY (tenant_id, event_type, ts)",
    "TTL ts + INTERVAL " + ttlDays + " DAY DELETE;",
  ];
  return { ok: true, table, ttlDays, partitionBy, code: lines.join("\n") + "\n" };
}
