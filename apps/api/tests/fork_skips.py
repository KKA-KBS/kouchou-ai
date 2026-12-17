"""このフォークで意図して変えた動作を確かめる、フォーク元のテストを飛ばす

フォーク元のテストファイルには手を入れず、飛ばすテストと理由をここにまとめる。
取り込みのたびに、ここに載ったテストがまだあるか・理由が今も正しいかを見直す。
tests/conftest.py の末尾で pytest_collection_modifyitems を読み込んで使う。
"""

import pytest

# nodeid の前方一致 → 理由
FORK_SKIPS: dict[str, str] = {
    # src/fork_features.py で閉じた機能
    "tests/routers/test_report_reader.py": "読み取り専用 API（#1253）はテナントで絞り込まないので、このフォークでは 404 で閉じている",
    "tests/services/test_report_launcher.py::test_build_config_original_comments_default_off_and_passes_opt_in": (
        "元コメント本文の公開（#1155）は、このフォークでは常に false にする"
    ),
    # AWS 向けのイメージ
    "tests/test_dockerfile_dependencies.py::test_api_dockerfile_installs_analysis_core_with_full_extra": (
        "埋め込みは Bedrock（Titan）なので、torch を含む full ではなく gemini,clustering を入れる"
    ),
    # 状態ファイルの保存のたびに S3 へ上げるので（report_status.save_status）、フォーク元の明示的な同期と合わせて 2 回上がる
    "tests/services/test_report_status_storage_sync.py::TestStatusSyncedToStorage::test_visibility_change_uploads_status": (
        "状態ファイルは保存のたびにも S3 へ上げるので、アップロードが 1 回にならない"
    ),
    "tests/services/test_report_status_storage_sync.py::TestStatusSyncedToStorage::test_delete_endpoint_uploads_status": (
        "状態ファイルは保存のたびにも S3 へ上げるので、アップロードが 1 回にならない"
    ),
    "tests/services/test_report_status_storage_sync.py::TestStatusSyncedToStorage::test_update_report_config_uploads_status": (
        "状態ファイルは保存のたびにも S3 へ上げるので、アップロードが 1 回にならない"
    ),
}


def pytest_collection_modifyitems(config, items):
    for item in items:
        for prefix, reason in FORK_SKIPS.items():
            if item.nodeid.startswith(prefix):
                item.add_marker(pytest.mark.skip(reason=f"fork: {reason}"))
                break
