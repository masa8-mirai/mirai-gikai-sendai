// Neon (Postgres) から仙台データを読み、静的版と同じ形で返す Vercel Function。
// 接続文字列は環境変数 DATABASE_URL のみ（コード・Gitに書かない）。
import { neon } from '@neondatabase/serverless';

export default async function handler(req, res) {
  if (!process.env.DATABASE_URL) {
    return res.status(503).json({ error: 'DATABASE_URL is not set' });
  }
  try {
    const sql = neon(process.env.DATABASE_URL);
    const sessions = await sql`
      select id, slug, name,
             to_char(start_date,'YYYY-MM-DD') as start,
             to_char(end_date,'YYYY-MM-DD') as end,
             note, updated_at
      from sessions order by sort_order`;
    const bills = await sql`
      select session_id, number, title, category, result,
             summary_easy, summary_hard, source_url
      from bills order by session_id, sort_order`;
    const questions = await sql`
      select session_id, member, faction, type,
             to_char(asked_on,'YYYY-MM-DD') as date, items, source_url
      from questions order by session_id, sort_order`;
    const latest = sessions.reduce((a, s) => (s.updated_at > a ? s.updated_at : a), '');
    const fmt = latest
      ? new Date(latest).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })
      : '';
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({
      updated: fmt,
      sessions: sessions.map((s) => ({
        session: { slug: s.slug, name: s.name, start: s.start, end: s.end, note: s.note },
        bills: bills.filter((b) => b.session_id === s.id)
          .map(({ session_id, ...rest }) => rest),
        questions: questions.filter((x) => x.session_id === s.id)
          .map(({ session_id, ...rest }) => rest),
      })),
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'database read failed' });
  }
}
