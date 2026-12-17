"""このフォークで閉じているフォーク元の機能

フォーク元の新機能のうち、テナント分け・S3 保存・Bedrock の前提と合わないものをここで止める。
フォーク元のルーターやサービスには手を入れず、取り込みのたびの衝突を増やさないため、
止める場所はこのファイルにまとめる（docs: 親リポジトリの docs/upstream-sync-plan.md）。
"""

import re

# 受け付けない API。(メソッド, パスの正規表現)。メソッドが None なら全メソッド。
DISABLED_ROUTES: tuple[tuple[str | None, re.Pattern[str]], ...] = (
    # ポンチ絵生成（#1266）。テナントの確認と S3 からの取得を通らず、OpenAI の画像 API を直接呼ぶ。
    ("POST", re.compile(r"^/admin/reports/[^/]+/ponchie/?$")),
    # 読み取り専用 REST API・MCP（#1253）。テナントで絞り込まずに全レポートを返す。
    (None, re.compile(r"^/admin/v1/reports(/.*)?$")),
)

# サーバーで常に上書きする分析設定。画面や API から送られた値は使わない。
FORCED_CONFIG: dict[str, object] = {
    # 元コメント本文を公開レポートに含める opt-in（#1155）。個人情報の公開につながるので使わない。
    "enable_original_comments": False,
}


def is_disabled_route(method: str, path: str) -> bool:
    return any((m is None or m == method.upper()) and pattern.match(path) for m, pattern in DISABLED_ROUTES)


def enforce_fork_config(config: dict) -> dict:
    config.update(FORCED_CONFIG)
    return config
