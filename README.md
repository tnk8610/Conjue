# Conjugue v0.1.0

フランス語動詞活用の記述式PWA。初期実装版です。正式な動詞リストは未提供のため、13動詞・208活用表の仮データを収録しています。難易度は仮設定です。

## GitHub Pages で公開する（Macに開発環境を入れない方法）

1. GitHubで `conjugue` などの名前で Public リポジトリを作成します。READMEを自動生成しない空のリポジトリでも構いません。
2. ZIPを解凍し、`conjugue` フォルダの**中身**（package.json、src、dataなど）をリポジトリのルートに置きます。`.github/workflows/deploy.yml` が必須です。MacのFinderでは Command+Shift+. で隠しファイルを表示できます。ブラウザのアップロードで隠しフォルダが入らない場合、GitHubの Add file → Create new file で `.github/workflows/deploy.yml` を作り、同梱ファイルの内容を貼り付けてください。
3. main ブランチへコミットします。Settings → Pages → Build and deployment → Source を GitHub Actions に設定します。
4. Actions タブの Deploy Conjugue を開き、必要なら Run workflow を押します。build/deploy が成功したら Settings → Pages の URL を開きます。
5. iPhoneでは Safari の共有メニュー → ホーム画面に追加。最初は通信可能な状態で読み込み、以降オフラインでも利用できます（ブラウザがキャッシュを保持している場合）。

URLの例: `https://YOUR-NAME.github.io/conjugue/`。

### 更新

新しいZIPの中身で同名ファイルを上書きし、変更・削除をコミットします。旧版の不要ファイルは削除してください。`.github` は維持します。同じ公開URLとブラウザを使う限り保存状態は原則維持されます。別リポジトリでも同一オリジンの場合は保存キーが共通なので、テスト用と本番用は別のブラウザプロファイルで試すことを推奨します。

## ローカル開発（任意）

Node.js 22、Python 3 を使用。

```sh
npm install
python3 scripts/build-verbs.py
npm test
npm run dev
npm run build
npm run preview
```

## 動詞データ

`data/verbs.csv` は全活用入りの原本。`data/input-template.csv` はユーザーが原形と難易度だけ記入するためのテンプレート。正式データを提供後に原本を更新する。`scripts/build-verbs.py` が検証・JSON変換を行う（活用の生成や言語学的な正確性の保証をするものではない）。別解は `|` 区切り、存在しない時制の欄は全て空白。CSVはUTF-8。`src/verbs.json` は自動生成。

## 暫定実装・制約

- 1周モードはカテゴリ別に管理し、範囲変更ではチェックを維持。選択範囲が全チェック済みの場合、次の開始時にその範囲だけ解除。通常と苦手は独立。ランダム・誤答再練習はチェック対象外。誤答再練習は重複を除く。
- 出題数1〜100、初期値5。初期モードは完全ランダム。現在のみON、動詞種類は全ON。
- 保存は初期版では一貫性を優先し、単一のlocalStorageレコードにまとめている（IndexedDB移行は次版候補）。容量制限あり。永続化要求を実施するが、ブラウザの削除や別端末への同期は保証しない。複数タブでの同時操作は非対応。
- 学習記録は採点時に追加し、完了したセッションのみ練習回数に計上。画面内の戻るボタンでセッションを破棄し、再読み込みは復元する。
- PWAアイコンは仮。正式動詞データ・実機検証・ブラウザ履歴操作の詳細は今後確認する。
- 開発環境のネットワーク制約により npm 依存関係を取得できず、Vite本ビルドとReact画面の実行は未検証。純粋な出題・採点ロジックのテストとCSV変換は実行済み。GitHub Actionsで初回ビルドを確認すること。
