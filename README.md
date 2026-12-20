# みらい議会＠仙台市（Neon版）

公開URL: https://mirai-gikai-sendai.vercel.app

名取Neon版（`~/workspace/mirai-gikai-natori/`）と同じ型。個人が非公式に運営し、チームみらいの公式サイトではない。チームみらいのブランドカラー・ロゴは使っていない。AIインタビュー等のAI機能は提供していない（index.html「このサイトについて」・利用規約・プライバシーポリシーに明記）。

- 資料: 仙台市議会公式サイトのみ（議案処理結果、一般質問・代表質問要旨、議会だより、議員名簿）
- 掲載: 令和8年 全4会期（第1〜4回定例会、臨時会なし）、議案等185件（81／21／47／36件）、代表質疑・一般質問130件・894項目、議員名簿は定数55・掲載54人。第4回定例会は会議結果・会派別賛否が公式未公表のため、意見書第14号以外は「未定」表示とし、公表後に補完する
- DB: Neonプロジェクト `mirai-gikai-sendai`（aws-ap-southeast-1 / Singapore）、接続は環境変数 `DATABASE_URL` のみ。スキーマは `db/schema.sql`
- Vercel: プロジェクト `mirai-gikai-sendai`、Functionリージョン sin1（`vercel.json`）
- 元データ: `~/workspace/mirai-gikai-sendai-data/bills.json` / `questions.json` / `members.json`、`node scripts/seed.mjs` で `db/seed.sql` を生成
- トップ画像: `img/hero.webp` は生成AIで作成した定禅寺通のケヤキ並木のイメージ。実写・公式写真は使わず、サイト上に「AIが生成した画像です」と明記
- フッター: 最終更新日2026年12月20日、次回更新予定日2026年12月27日を静的に表示
- 更新: 毎週公式確認（cron `mirai-gikai-sendai-quarterly-update-check` と `sendai-fork-bill-details-weekly`）。更新材料がそろっていない回はサイトもフッターも変更せず、報告もしない。ただし2か月更新できていない場合はフッター日付だけ更新して再公開する（2026-12-20決定）
- 議案個別ページ: `?bill=<会期slug>--<議案番号>`。URLを直接開いても表示できる
- 情報アクセシビリティ: スキップリンク、フォーカス表示（選択中タブでも埋もれない）、会期タブのキーボード操作（←→/Home/End）とtablist/tab/tabpanel関連付け、見出し階層、リンク文言で行き先が分かる（議案名入り・PDF/外部リンク明示）、審議結果は文字表示、コントラスト確保、prefers-reduced-motion / forced-colors 対応、ヒーロー代替テキストとキャプションの二重読み上げ回避
- 公開前チェック4点: 名取Neon版の型のため、自動admin付与・本家名義の規約表記・本家フォーム／FAQ／寄附へのリンク・所有者設定ファイルや本家AI文言の残りが無いことを作成時にgrepで確認。誤り報告は自分のリポジトリのIssuesへ。ソースはAGPL-3.0で公開し、フッターにリポジトリへのリンクを掲載
- ソース公開: GitHub `masa8-mirai/mirai-gikai-sendai`（https://github.com/masa8-mirai/mirai-gikai-sendai ）でAGPL-3.0公開。フッターのソース／Issuesリンクも同リポジトリを指す。トップ画像 `img/hero.webp` はバイナリのためGitHub連携経由ではpushできず、リポジトリには含まれていない（公開サイトのデプロイには含まれる）
