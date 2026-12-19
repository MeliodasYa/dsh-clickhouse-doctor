/**
 * dsh-clickhouse-doctor — Browser UI (Apple HIG ClickHouse Doctor Workbench, zero external deps).
 */
window.__ModuleLoader__.load({
  id: "dsh-clickhouse-doctor",
  factory: (require) => {
    const React = require("react");
    const { useState, useEffect, useCallback } = React;
    const h = React.createElement;

    const PANEL_ID = "dsh-clickhouse-doctor-panel";
    const SIDE_ID = "dsh-clickhouse-doctor-side";
    const API_BASE = "/dsh-clickhouse-doctor/api";
    const STYLE_ID = "dsh-clickhouse-doctor-style";

    const I18N = {
      "en": {
        "filesScanned": "Files",
        "critical": "Critical",
        "liveAlerts": "Live Alerts",
        "scanning": "Auditing...",
        "title": "ClickHouse Doctor",
        "subtitle": "Query SQLi · ALTER Mutations · SELECT * Wide Scan · Unpruned FINAL · Missing TTL",
        "auditTab": "CH Flaws",
        "guardTab": "MergeTree DDL Gen",
        "hits": "CH Flaws",
        "scanBtn": "Audit ClickHouse",
        "genBtn": "Generate Safe DDL",
        "noScan": "Click Audit ClickHouse to stop costly ALTER TABLE mutations and full-table FINAL scans.",
        "cleanMsg": "ClickHouse queries bind parameters, project narrow columns, and define TTL/ORDER BY."
      },
      "zh": {
        "filesScanned": "已扫文件",
        "critical": "高危",
        "liveAlerts": "写入告警",
        "scanning": "正在审计...",
        "title": "ClickHouse Doctor 列存与查询诊断",
        "subtitle": "查询拼接 SQLi · 重型 ALTER 变更 · 宽表 SELECT * · 无条件 FINAL · 缺 TTL/排序键",
        "auditTab": "列存隐患",
        "guardTab": "安全 DDL 生成",
        "hits": "CH 隐患",
        "scanBtn": "审计 ClickHouse",
        "genBtn": "生成 MergeTree 建表",
        "noScan": "点击「审计 ClickHouse」，避开把 ClickHouse 当 OLTP 频繁 ALTER UPDATE 拖死集群。",
        "cleanMsg": "参数化查询、列裁剪、分区裁剪与 MergeTree TTL/ORDER BY 均已规范！"
      }
    };

    const CSS = `
.ch-root { --ch-bg:#f5f5f7; --ch-surface:#ffffff; --ch-glass:rgba(255,255,255,0.78); --ch-fill:rgba(118,118,128,0.12); --ch-border:rgba(60,60,67,0.12); --ch-text:#1d1d1f; --ch-text-2:rgba(29,29,31,0.68); --ch-blue:#0071e3; --ch-green:#248a3d; --ch-red:#d70015; --ch-red-tint:rgba(255,59,48,0.14); --ch-font:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","PingFang SC",sans-serif; --ch-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace; font-family:var(--ch-font); color:var(--ch-text); background:var(--ch-bg); height:100%; display:flex; flex-direction:column; overflow:hidden; -webkit-font-smoothing:antialiased; }
html.dark .ch-root,[data-theme="dark"] .ch-root,[data-color-mode="dark"] .ch-root { --ch-bg:#000000; --ch-surface:#1c1c1e; --ch-glass:rgba(28,28,30,0.78); --ch-fill:rgba(118,118,128,0.24); --ch-border:rgba(255,255,255,0.12); --ch-text:#f5f5f7; --ch-text-2:rgba(245,245,247,0.70); --ch-blue:#0a84ff; --ch-green:#30d158; --ch-red:#ff453a; --ch-red-tint:rgba(255,69,58,0.18); }
@media (prefers-color-scheme:dark) { .ch-root { --ch-bg:#000000; --ch-surface:#1c1c1e; --ch-glass:rgba(28,28,30,0.78); --ch-fill:rgba(118,118,128,0.24); --ch-border:rgba(255,255,255,0.12); --ch-text:#f5f5f7; --ch-text-2:rgba(245,245,247,0.70); --ch-blue:#0a84ff; --ch-green:#30d158; --ch-red:#ff453a; --ch-red-tint:rgba(255,69,58,0.18); } }
.ch-num { font-variant-numeric:tabular-nums; }
.ch-bar { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px; background:var(--ch-glass); backdrop-filter:blur(20px) saturate(180%); border-bottom:1px solid var(--ch-border); flex-wrap:wrap; }
.ch-seg { display:inline-flex; padding:2px; gap:2px; background:var(--ch-fill); border-radius:10px; }
.ch-seg button { border:0; background:transparent; color:var(--ch-text-2); font-size:12px; font-weight:500; padding:4px 10px; border-radius:8px; cursor:pointer; }
.ch-seg button[aria-selected="true"] { background:var(--ch-surface); color:var(--ch-text); box-shadow:0 1px 3px rgba(0,0,0,0.12); }
.ch-btn { border:0; border-radius:9999px; font-size:12px; font-weight:500; padding:6px 13px; cursor:pointer; background:var(--ch-fill); color:var(--ch-text); }
.ch-btn-primary { background:var(--ch-blue); color:#fff; }
.ch-body { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:12px; }
.ch-bento { display:grid; grid-template-columns:repeat(auto-fit,minmax(135px,1fr)); gap:10px; }
.ch-card { background:var(--ch-surface); border:1px solid var(--ch-border); border-radius:14px; padding:13px 15px; }
.ch-kpi-label { font-size:11px; color:var(--ch-text-2); font-weight:500; }
.ch-kpi-val { font-size:21px; font-weight:600; letter-spacing:-0.025em; margin-top:3px; }
.ch-pill { display:inline-flex; align-items:center; gap:6px; padding:3px 9px; border-radius:9999px; font-size:11px; font-weight:600; border:1px solid var(--ch-border); background:var(--ch-fill); cursor:pointer; }
.ch-badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; font-size:11px; font-weight:600; }
.ch-area { width:100%; min-height:110px; box-sizing:border-box; background:var(--ch-fill); border:1px solid transparent; border-radius:10px; padding:9px 11px; color:var(--ch-text); font-family:var(--ch-mono); font-size:12px; outline:none; resize:vertical; }
`;

    function ensureStyle() { if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) { const el = document.createElement("style"); el.id = STYLE_ID; el.textContent = CSS; document.head.appendChild(el); } }
    function GlyphIcon({ size = 18 }) {
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" },
        h("path", { d: "M5 5L5 19M9 5L9 19M13 5L13 19M17 5L17 19M20 10L20 14" })
      );
    }
    async function apiFetch(route, opts = {}) { const res = await fetch(`${API_BASE}${route}`, { headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts }); return res.json(); }
    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() { return this.state.error ? h("div", { className: "ch-root", style: { padding: 16 } }, String(this.state.error.message || this.state.error)) : this.props.children; }
    }

    function MainPanel({ defaultLang = "zh" }) {
      const [lang, setLang] = useState(defaultLang);
      const t = I18N[lang] || I18N.en;
      const [tab, setTab] = useState("audit");
      const [state, setState] = useState(null);
      const [scan, setScan] = useState(null);
      const [ifaceIn, setIfaceIn] = useState("table=events_log ttlDays=90 partitionBy=toYYYYMM(ts)");
      const [gRes, setGRes] = useState(null);
      const [busy, setBusy] = useState(false);

      useEffect(() => { ensureStyle(); }, []);
      const refresh = useCallback(async () => { try { const r = await apiFetch("/state"); if (r?.ok) { setState(r); if (r.lastScan) setScan(r.lastScan); } } catch {} }, []);
      useEffect(() => { refresh(); }, [refresh]);

      async function runScan() { setBusy(true); try { const r = await apiFetch("/scan", { method: "POST", body: JSON.stringify({}) }); if (r?.ok) setScan(r); } finally { setBusy(false); } }
      async function genGuard() { setBusy(true); try { setGRes(await apiFetch("/generate", { method: "POST", body: JSON.stringify({ input: ifaceIn }) })); } finally { setBusy(false); } }

      return h("div", { className: "ch-root" },
        h("div", { className: "ch-bar" },
          h("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, h(GlyphIcon, { size: 19 }),
            h("div", null, h("div", { style: { fontSize: 14, fontWeight: 600, letterSpacing: "-0.02em" } }, t.title), h("div", { style: { fontSize: 11, color: "var(--ch-text-2)" } }, t.subtitle))
          ),
          h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            h("div", { className: "ch-seg" },
              h("button", { "aria-selected": tab === "audit", onClick: () => setTab("audit") }, t.auditTab),
              h("button", { "aria-selected": tab === "guard", onClick: () => setTab("guard") }, t.guardTab)
            ),
            h("button", { className: "ch-btn", onClick: () => setLang(lang === "zh" ? "en" : "zh") }, lang === "zh" ? "EN" : "中文"),
            h("button", { className: "ch-btn ch-btn-primary", disabled: busy, onClick: runScan }, busy ? t.scanning : t.scanBtn)
          )
        ),
        h("div", { className: "ch-body" },
          h("div", { className: "ch-bento ch-num" },
            h("div", { className: "ch-card" }, h("div", { className: "ch-kpi-label" }, t.filesScanned), h("div", { className: "ch-kpi-val" }, scan?.filesScanned ?? 0)),
            h("div", { className: "ch-card" }, h("div", { className: "ch-kpi-label" }, t.hits), h("div", { className: "ch-kpi-val", style: { color: (scan?.totalFindings || 0) > 0 ? "var(--ch-red)" : "var(--ch-green)" } }, scan?.totalFindings ?? 0)),
            h("div", { className: "ch-card" }, h("div", { className: "ch-kpi-label" }, t.critical), h("div", { className: "ch-kpi-val", style: { color: (scan?.criticalCount || 0) > 0 ? "var(--ch-red)" : "var(--ch-text)" } }, scan?.criticalCount ?? 0)),
            h("div", { className: "ch-card" }, h("div", { className: "ch-kpi-label" }, t.liveAlerts), h("div", { className: "ch-kpi-val" }, state?.liveAlerts?.length ?? 0))
          ),
          tab === "audit" && (!scan ? h("div", { className: "ch-card", style: { color: "var(--ch-text-2)", fontSize: 13 } }, t.noScan)
            : scan.totalFindings === 0 ? h("div", { className: "ch-card", style: { color: "var(--ch-green)", fontSize: 13, fontWeight: 500 } }, t.cleanMsg)
            : h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
                ...scan.findings.slice(0, 60).map((f, idx) => h("div", { key: idx, className: "ch-card" },
                  h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                    h("span", { style: { fontFamily: "var(--ch-mono)", fontWeight: 600, fontSize: 12.5 } }, `${f.file}:${f.line}:${f.column}`),
                    h("span", { className: "ch-badge", style: { background: "var(--ch-red-tint)", color: "var(--ch-red)" } }, `${f.severity} · ${f.ruleId}`)
                  ),
                  h("div", { style: { fontSize: 12, color: "var(--ch-text-2)", marginTop: 4 } }, f.message),
                  h("div", { style: { fontSize: 11.5, color: "var(--ch-green)", marginTop: 4 } }, f.fixHint)
                )))),
          tab === "guard" && h("div", { className: "ch-card", style: { display: "flex", flexDirection: "column", gap: 10 } },
            h("textarea", { className: "ch-area", value: ifaceIn, onChange: (e) => setIfaceIn(e.target.value) }),
            h("div", null, h("button", { className: "ch-btn ch-btn-primary", disabled: busy, onClick: genGuard }, t.genBtn)),
            gRes && h("pre", { style: { fontFamily: "var(--ch-mono)", fontSize: 11.5, background: "var(--ch-fill)", padding: "8px 10px", borderRadius: 10, margin: 0, overflowX: "auto" } }, gRes.code || JSON.stringify(gRes, null, 2))
          )
        )
      );
    }

    function HeaderPill({ onClick }) {
      const [scan, setScan] = useState(null);
      useEffect(() => { ensureStyle(); let a = true; const l = async () => { try { const r = await apiFetch("/state"); if (a && r?.ok) setScan(r.lastScan); } catch {} }; l(); const t = setInterval(l, 15000); return () => { a = false; clearInterval(t); }; }, []);
      const c = scan?.totalFindings ?? 0;
      return h("button", { className: "ch-pill ch-num", onClick, title: "Open ClickHouse Doctor" },
        h("span", { style: { width: 7, height: 7, borderRadius: "50%", background: !scan ? "#8e8e93" : c > 0 ? "#ff3b30" : "#34c759", display: "inline-block" } }),
        h("span", null, scan ? `CH · ${c} flaws` : "CH · Ready")
      );
    }

    function apply(ctx) {
      const lang = String(ctx?.locale?.current || (typeof navigator !== "undefined" ? navigator.language : "zh")).toLowerCase().startsWith("zh") ? "zh" : "en";
      const wrap = () => () => h(ErrorBoundary, null, h(MainPanel, { defaultLang: lang }));
      try {
        ctx.slots?.inject?.("main", function* () { yield ctx.slots.register({ name: "main", key: PANEL_ID }, wrap()); });
        ctx.slots?.inject?.("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 223, label: () => "ClickHouse Doctor" }, () => h(GlyphIcon, { size: 18 })));
      } catch {}
      try {
        ctx.effect?.(() => ctx.sidebarRightTabs?.register?.({
          id: SIDE_ID, kind: SIDE_ID, priority: "extension", title: () => "ClickHouse Doctor",
          guide: [{ id: "chguide", order: 213, title: () => "ClickHouse Doctor", description: () => "ClickHouse OLAP Schema, Mutation & Query Auditor" }],
        }), "dsh-clickhouse-doctor: side tab");
        ctx.slots?.inject?.("sidebar.right.pane.tab", () => ctx.slots.register({ name: "sidebar.right.pane.tab", key: SIDE_ID }, wrap()));
        ctx.slots?.inject?.("conversation.session.header.utilities", () => ctx.slots.register({ name: "conversation.session.header.utilities", id: "dsh-clickhouse-doctor-hdr", order: 195 }, () =>
          h(HeaderPill, { onClick: () => ctx.sidebarRight?.open?.({ kind: SIDE_ID }) || ctx.layout?.openPanel?.(PANEL_ID) })
        ));
      } catch {}
    }

    return { apply, inject: ["slots", "locale", "sidebarRightTabs", "sidebarRight", "layout"] };
  },
});
