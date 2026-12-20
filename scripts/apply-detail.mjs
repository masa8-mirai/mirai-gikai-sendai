// detail-r8-*.json の詳しい版原稿を bills.json の summary_hard に取り込み、
// Neon DB の bills.summary_hard を更新する。
// 接続文字列は一時ファイル（0600）から読み、表示しない。
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';

const dataDir = new URL('../../mirai-gikai-sendai-data/', import.meta.url);
const billsPath = new URL('bills.json', dataDir);
const billsData = JSON.parse(readFileSync(billsPath, 'utf8'));

let detailed = 0, unpublished = 0, missing = [];
const updates = []; // {slug, number, detail}
for (const s of billsData.sessions) {
  const slug = s.session.slug;
  const detailPath = new URL(`detail-${slug}.json`, dataDir);
  if (!existsSync(detailPath)) { missing.push(slug); continue; }
  const detailData = JSON.parse(readFileSync(detailPath, 'utf8'));
  const map = new Map(detailData.bills.map((b) => [b.number, b]));
  for (const b of s.bills) {
    const d = map.get(b.number);
    if (!d) { missing.push(`${slug}:${b.number}`); continue; }
    b.summary_hard = d.detail;
    if (d.source_url) b.source_url = d.source_url;
    updates.push({ slug, number: b.number, detail: d.detail, source_url: d.source_url || b.source_url });
    if (d.status === 'detailed') detailed++; else unpublished++;
  }
}
console.log(`detailed=${detailed} unpublished=${unpublished} missing=${missing.length}`);
if (missing.length) { console.log('missing:', missing.slice(0, 20)); process.exit(1); }

writeFileSync(billsPath, JSON.stringify(billsData, null, 2) + '\n');
console.log('bills.json updated');

const uri = readFileSync(process.argv[2], 'utf8').trim();
const sql = neon(uri);
let n = 0;
for (const u of updates) {
  const r = await sql`
    update bills set summary_hard = ${u.detail}, source_url = ${u.source_url}, updated_at = now()
    where number = ${u.number}
      and session_id = (select id from sessions where slug = ${u.slug})
    returning id`;
  if (r.length !== 1) throw new Error(`update failed: ${u.slug} ${u.number} rows=${r.length}`);
  n++;
}
await sql`update sessions set updated_at = now()`;
const check = await sql`
  select s.slug, count(*)::int as bills,
         count(*) filter (where length(b.summary_hard) > 200)::int as long_detail,
         round(avg(length(b.summary_hard)))::int as avg_len
  from bills b join sessions s on s.id = b.session_id
  group by s.slug order by s.slug`;
console.log(`db updated rows=${n}`);
console.log(JSON.stringify(check));
