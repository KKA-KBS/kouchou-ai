/**
 * このフォークで意図して変えた動作を確かめる、フォーク元のテストを飛ばす。
 *
 * フォーク元のテストファイルには手を入れず、飛ばすテストと理由をここにまとめる。
 * 取り込みのたびに、ここに載ったテストがまだあるか・理由が今も正しいかを見直す。
 * キーはテストファイルのパスの末尾、値は [テスト名（it / test / describe の名前）, 理由] の並び。
 */
const FORK_SKIPS = {
  "app/[slug]/__tests__/page.test.tsx": [
    [
      "API が 404 以外のエラーを返した場合も、描画せずに throw する",
      "テナントのクッキーを読むため毎回描画し（force-dynamic）、connection() がリクエストの外では使えない",
    ],
    [
      "API が 404 を返した場合は notFound にする",
      "テナントのクッキーを読むため毎回描画し（force-dynamic）、connection() がリクエストの外では使えない",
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
