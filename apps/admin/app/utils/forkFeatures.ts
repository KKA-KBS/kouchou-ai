/**
 * このフォークで閉じているフォーク元の機能。
 *
 * テナント分け・S3 保存・Bedrock の前提と合わない新機能は、画面からも出さない。
 * フォーク元のファイルには、このフラグを見る 1 行の条件だけを足す（取り込みの衝突を増やさないため）。
 * API 側で止めている機能は apps/api/src/fork_features.py。
 */
export const forkFeatures = {
  /** ポンチ絵生成（#1266）。API 側でも止めている */
  ponchie: false,
  /** PowerPoint 書き出し（#1268）。利用者とテナントのヘッダを付けずに API を呼ぶ */
  powerPoint: false,
  /** 既存レポートからプロンプトを読み込む（#1272）。同上 */
  promptSourceLoader: false,
  /** 元コメント本文を公開レポートに含める opt-in（#1155）。API 側でも常に false にしている */
  originalComments: false,
  /** 作成前確認の API 利用料の目安（#1164）。OpenAI の単価が前提で、Bedrock では誤った額になる */
  costEstimate: false,
  /** 残高不足・レート制限時の API 課金ガイドへのリンク（#1236）。OpenAI 等の直接契約向けの案内 */
  apiBillingGuide: false,
} as const;
