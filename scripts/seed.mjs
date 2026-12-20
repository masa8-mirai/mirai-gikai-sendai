// bills.json / questions.json (~/workspace/mirai-gikai-sendai-data) から db/seed.sql を生成
// 会期slugはデータ内の slug を優先し、無ければ会期名（例: 令和8年第4回定例会 → r8-4、
// 令和8年第1回臨時会 → r8-1-rinji）から生成する。note/start/end もデータから取る。
import { readFileSync, writeFileSync } from 'node:fs';

const billsData = JSON.parse(readFileSync(new URL('../../mirai-gikai-sendai-data/bills.json', import.meta.url), 'utf8'));
const qData = JSON.parse(readFileSync(new URL('../../mirai-gikai-sendai-data/questions.json', import.meta.url), 'utf8'));
const billSessions = Array.isArray(billsData) ? billsData : billsData.sessions || [];
const qSessions = Array.isArray(qData) ? qData : qData.sessions || [];

const q = (v) => (v == null || v === '' ? 'null' : `'${String(v).replaceAll("'", "''")}'`);

// session は文字列（会期名）かオブジェクト（{name, slug, note, start, end} 等）のどちらでもよい
const sessionObj = (s) => (s && typeof s.session === 'object' && s.session !== null ? s.session : {});
const sessionName = (s) =>
  (typeof s.session === 'string' ? s.session : sessionObj(s).name) || s.name || '';

function slugFromName(name) {
  const m = String(name).match(/(令和|平成)\s*(\d+)\s*年.*?第\s*(\d+)\s*回\s*(定例会|臨時会)?/);
  if (m) {
    const era = m[1] === '令和' ? 'r' : 'h';
    return `${era}${m[2]}-${m[3]}${m[4] === '臨時会' ? '-rinji' : ''}`;
  }
  const ascii = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (ascii) return ascii;
  // 日本語のみで規則に当てはまらない会期名は、名前から決まる安定したslugにする
  let h = 0;
  for (const ch of String(name)) h = ((h * 31) + ch.codePointAt(0)) >>> 0;
  return `session-${h.toString(36)}`;
}

const slugOf = (s) => s.slug || sessionObj(s).slug || slugFromName(sessionName(s));

// bills側の会期順を基本に、questions側にしか無い会期も後ろに足す
const merged = new Map();
for (const s of billSessions) merged.set(slugOf(s), { bills: s, questions: null });
for (const s of qSessions) {
  const slug = slugOf(s);
  if (merged.has(slug)) merged.get(slug).questions = s;
  else merged.set(slug, { bills: null, questions: s });
}

const pick = (s, ...keys) => {
  if (!s) return null;
  for (const k of keys) {
    const v = s[k] ?? sessionObj(s)[k];
    if (v != null && v !== '') return v;
  }
  return null;
};

const lines = ['-- 自動生成: scripts/seed.mjs（出典は仙台市議会公式サイトのみ）', 'begin;'];
let bc = 0, qc = 0, ic = 0;
[...merged.entries()].forEach(([slug, { bills: bs, questions: qs }], si) => {
  const name = sessionName(bs || qs);
  const note = pick(bs, 'note') ?? pick(qs, 'note');
  const start = pick(bs, 'start', 'start_date') ?? pick(qs, 'start', 'start_date');
  const end = pick(bs, 'end', 'end_date') ?? pick(qs, 'end', 'end_date');
  lines.push(`insert into sessions (slug,name,start_date,end_date,note,sort_order) values (${q(slug)},${q(name)},${q(start)},${q(end)},${q(note)},${si}) on conflict (slug) do update set name=excluded.name,start_date=excluded.start_date,end_date=excluded.end_date,note=excluded.note,sort_order=excluded.sort_order,updated_at=now();`);
  (bs?.bills || []).forEach((b, i) => {
    bc++;
    lines.push(`insert into bills (session_id,number,title,category,result,summary_easy,summary_hard,source_url,sort_order) select id,${q(b.number)},${q(b.title)},${q(b.category)},${q(b.result)},${q(b.summary_easy)},${q(b.summary_hard)},${q(b.source_url)},${i} from sessions where slug=${q(slug)} on conflict (session_id,number) do update set title=excluded.title,category=excluded.category,result=excluded.result,summary_easy=excluded.summary_easy,summary_hard=coalesce(excluded.summary_hard,bills.summary_hard),source_url=excluded.source_url,sort_order=excluded.sort_order,updated_at=now();`);
  });
  (qs?.questions || []).forEach((x, i) => {
    qc++; ic += (x.items || []).length;
    lines.push(`insert into questions (session_id,member,faction,type,asked_on,items,source_url,sort_order) select id,${q(x.member)},${q(x.faction)},${q(x.type || '一般質問')},${q(x.date || x.asked_on)},${q(JSON.stringify(x.items || []))}::jsonb,${q(x.source_url)},${i} from sessions where slug=${q(slug)} on conflict (session_id,member,type) do update set faction=excluded.faction,asked_on=excluded.asked_on,items=excluded.items,source_url=excluded.source_url,sort_order=excluded.sort_order,updated_at=now();`);
  });
});
lines.push('commit;');
writeFileSync(new URL('../db/seed.sql', import.meta.url), lines.join('\n') + '\n');
console.log(`seed.sql: sessions=${merged.size} bills=${bc} questions=${qc} items=${ic}`);
