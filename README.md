# render-d.js

Render で Discord Bot と HTTP サーバーを一緒に起動する Node.js のサンプルです。

## 起動の流れ

1. [Dockerfile](Dockerfile) が Node.js 18 で `npm install` を実行し、`node server.js` を起動します。
2. [server.js](server.js) がポート `3000` で HTTP リクエストを受け付けます。GET にはテキストを返し、POST では `type=wake` を処理します。
3. 環境変数 `TOKEN` が設定されていれば [index.js](index.js) を読み込み、Discord に接続します。空の場合はプロセスが終了します。

## 依存関係の確認

リポジトリのルートで `npm pkg get dependencies` を実行すると、Bot を起動せずに依存パッケージの指定を確認できます。
