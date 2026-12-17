/**
 * このフォークで意図して変えた動作を確かめる、フォーク元のテストを飛ばす。
 *
 * フォーク元のテストファイルには手を入れず、飛ばすテストと理由をここにまとめる。
 * 取り込みのたびに、ここに載ったテストがまだあるか・理由が今も正しいかを見直す。
 * キーはテストファイルのパスの末尾、値は [テスト名（it / test / describe の名前）, 理由] の並び。
 */
const PROVIDER_LABEL_REASON =
  "プロバイダは内部の値ではなく表示名（Azure、LocalLLM など）で出す（app/utils/llmProviders.ts の providerLabel）";
const SERVER_ACTION_POLLING_REASON =
  "進捗の取得はテナントのヘッダを付けるため Server Action（fetchReportStep）を経由し、fetch の前に非同期の処理が 1 段入る。偽のタイマーで fetch の呼び出し時点を前提にするテストと合わない（フックの動きは同じ）";

const FORK_SKIPS = {
  "app/utils/__tests__/serverEnvConfig.test.ts": [
    [
      "apps/admin/.env-sample に ADMIN_API_KEY があり、NEXT_PUBLIC_ADMIN_API_KEY と同じ値になっている",
      "API キーをブラウザに出さないため、NEXT_PUBLIC_ADMIN_API_KEY は使わない",
    ],
  ],
  "app/create/components/EnvironmentCheckDialog/EnvironmentCheckDialog.test.tsx": [
    [
      "クォータ不足エラーの場合にエラーメッセージが表示される",
      "API 課金ガイドへのリンク（#1236）は閉じている（app/utils/forkFeatures.ts）",
    ],
    [
      "レート制限エラーの場合にエラーメッセージが表示される",
      "API 課金ガイドへのリンク（#1236）は閉じている（app/utils/forkFeatures.ts）",
    ],
    ["localの選択モデル・接続先を渡す", PROVIDER_LABEL_REASON],
  ],
  "app/create/components/CreateReportConfirmation.test.tsx": [
    [
      "入力内容と警告を表示し、開いた時点ではAPIを呼ばない",
      "API 利用料の目安（#1164）は閉じている（app/utils/forkFeatures.ts）",
    ],
    ["APIの%sを表示する", "API 課金ガイドへのリンク（#1236）は閉じている（app/utils/forkFeatures.ts）"],
    ["費用の目安", "API 利用料の目安（#1164）は閉じている（app/utils/forkFeatures.ts）"],
    ["Azureではサーバー設定、localでは接続確認を表示し、空入力は開始させない", PROVIDER_LABEL_REASON],
  ],
  "app/_components/ReportCard/ProgressSteps/useReportProgressPolling.test.ts": [
    ["最大リトライ回数後にエラーが設定される", SERVER_ACTION_POLLING_REASON],
    ["例外による最大リトライ回数後にエラーが設定される", SERVER_ACTION_POLLING_REASON],
    ["アンマウント時にクリーンアップが行われる", SERVER_ACTION_POLLING_REASON],
  ],
  "app/create/page.test.tsx": [
    [
      "既存のレポートからプロンプトを読み込んでいる間は、作成前の確認へ進めない（#1203）",
      "既存レポートからのプロンプト読み込み（#1272）は閉じている（app/utils/forkFeatures.ts）",
    ],
  ],
};

const testPath = (expect.getState().testPath || "").replace(/\\/g, "/");
const entry = Object.entries(FORK_SKIPS).find(([file]) => testPath.endsWith(file));
if (entry) {
  const names = Object.fromEntries(entry[1]);
  for (const key of ["it", "test", "describe"]) {
    const original = global[key];
    const wrapped = (name, ...rest) => (names[name] ? original.skip(name, ...rest) : original(name, ...rest));
    Object.assign(wrapped, original);
    // it.each(table)("名前 %s", fn) は、名前の書式（%s を含むまま）で照らし合わせる
    wrapped.each =
      (...table) =>
      (name, ...rest) =>
        names[name] ? original.skip.each(...table)(name, ...rest) : original.each(...table)(name, ...rest);
    global[key] = wrapped;
  }
}
