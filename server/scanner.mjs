import path from "node:path";

const EXTS = new Set([".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".mts", ".cts", ".py", ".json", ".yml", ".yaml", ".sql", ".xml", ".plist", ".env"]);

export function isEligibleFile(filePath) {
  const norm = String(filePath || "").toLowerCase();
  const base = path.basename(norm);
  if (norm.endsWith(".d.ts") || norm.endsWith(".min.js") || base === "package-lock.json" || base === "last-scan.json") return false;
  return EXTS.has(path.extname(norm));
}

function codeLines(text, ext) {
  let src = String(text || "");
  const hashComment = ext === ".py" || ext === ".yml" || ext === ".yaml" || ext === ".env";
  const sqlComment = ext === ".sql";
  if (!hashComment && !sqlComment) src = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  return src.split(/\r?\n/).map((line) => {
    if (hashComment) return line.replace(/(^|\s)#.*$/, "$1");
    if (sqlComment) return line.replace(/(^|\s)--.*$/, "$1");
    return line.replace(/(^|[^:"'\\])\/\/.*$/, "$1");
  });
}

export function scanText(rawText, fileLabel = "sql/events.sql") {
  const ext = path.extname(String(fileLabel).toLowerCase());
  const rawLines = String(rawText || "").split(/\r?\n/);
  const lines = codeLines(rawText, ext);
  const findings = [];
  const push = (ruleId, severity, i, col, message, fixHint) => {
    findings.push({ ruleId, severity, file: fileLabel, line: i + 1, column: Math.max(1, col + 1), snippet: String(rawLines[i] || "").trim().slice(0, 140), message, fixHint });
  };

  for (let i = 0; i < lines.length; i += 1) {
    const code = lines[i];
    if (!code.trim()) continue;
    if (/clickhouse\.(?:query|command)\s*\([^)]*(?:\+|f["'])/.test(code)) {
      push("CH_RAW_SQL_CONCAT_INJECTION", "CRITICAL", i, 0,
        "Concatenating variables inside clickhouse.query/command creates SQL injection.",
        "Use ClickHouse query_params placeholders ({id:String}).");
    }
    if (/ALTER\s+TABLE\s+[a-zA-Z0-9_.]+\s+(?:UPDATE|DELETE)\b/i.test(code)) {
      push("CH_SYNC_ALTER_TABLE_MUTATION_IN_LOOP", "HIGH", i, 0,
        "ALTER TABLE UPDATE/DELETE triggers heavy full-part rewrites in ClickHouse and degrades cluster I/O.",
        "Prefer ReplacingMergeTree, lightweight deletes, or partition drops.");
    }
    if (/SELECT\s+\*\s+FROM\b/i.test(code) && !/\bLIMIT\s+\d+/i.test(code)) {
      push("CH_UNBOUNDED_SELECT_STAR_COLUMNAR", "MEDIUM", i, 0,
        "SELECT * without LIMIT on wide ClickHouse columnar tables reads every column file from disk.",
        "Select explicit columns and apply a LIMIT.");
    }
    if (/FROM\s+[a-zA-Z0-9_.]+\s+FINAL\b/i.test(code) && !/\bWHERE\b/i.test(code)) {
      push("CH_FINAL_MODIFIER_WITHOUT_WHERE", "HIGH", i, 0,
        "Querying with FINAL without a WHERE partition/key filter forces a massive merge scan.",
        "Filter by ORDER BY prefix and partition key alongside FINAL.");
    }
    if (/ENGINE\s*=\s*(?:Replacing)?MergeTree\b/i.test(code) && !/TTL\b/i.test(lines.slice(i, i + 4).join(" "))) {
      push("CH_MERGE_TREE_MISSING_ORDER_BY_OR_TTL", "LOW", i, 0,
        "MergeTree table omits a TTL retention clause, risking unbounded disk growth on event tables.",
        "Define PARTITION BY, ORDER BY, and TTL ts + INTERVAL 90 DAY.");
    }
  }
  return findings;
}
