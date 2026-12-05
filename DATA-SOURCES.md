# データの準備

- `data/flelex/FleLex_TT_Beacco.tsv`: FLELex / Beacco (TreeTagger)。https://cental.uclouvain.be/cefrlex/flelex/ — CC BY-NC-SA 4.0（配布前に取得元のライセンス文書と著者表記を確認・同梱すること）。CEFRレベルを抽出。
- `data/conjugaison-app/conjugaisons-a.json` ～ `conjugaisons-z.json`: https://conjugaison.app/donnees — CC0 1.0。活用形を抽出。
- `data/translations/translations-A1.csv` ～ `translations-C2.csv`（A1,A2,B1,B2,C1,C2）：AI生成の日本語訳。辞書照合未実施。

ルートから `python3 scripts/build-verbs.py` を実行すると `src/verbs.json` と `data/build-report.json` を生成する。元データは変更しない。旧 `data/verbs.csv` は参照しない。

report の `unmatched` は原形が一致しない動詞、`no_supported_forms` は対応時制なし、`unmapped_labels` は未対応の法・時制・人称ラベル（意図的に出題しない法・時制も含む）。本物の26ファイルを使用した全件検証は未実施。動詞の種類は第1群er、第2群ir、代表的な規則的-re動詞、その他不規則の暫定分類。原形一致のみで代名動詞を推測生成しない。

旧難易度の学習履歴は保存するが、新レベルの設定は初期化し、旧難易度で中断したセッションは終了する。
