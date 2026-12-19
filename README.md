# dsh-clickhouse-doctor

Zero-token ClickHouse OLAP schema & SQL auditor: flags interpolated clickhouse.query() SQLi, heavy ALTER TABLE UPDATE/DELETE mutations, unbounded SELECT * scans on wide columnar tables, unpruned FINAL table scans without WHERE, and MergeTree DDLs missing ORDER BY or TTL.

Built for **DeepSeek Harness (`dsh`)**: zero npm dependencies, zero LLM tokens, owner-only API routes.

## Agent tools

- `clickhouse_doctor_scan`: Scan ClickHouse SQL and client files for SQLi concatenation, ALTER TABLE mutations, unbounded SELECT *, unpruned FINAL scans, and MergeTree ORDER BY/TTL gaps.
- `clickhouse_doctor_generate_ddl`: Generate ClickHouse MergeTree DDL with PARTITION BY, ORDER BY & TTL from 'table=events_log ttlDays=90 partitionBy=toYYYYMM(ts)'.

## Develop

```bash
npm run check
```

## License

MIT
