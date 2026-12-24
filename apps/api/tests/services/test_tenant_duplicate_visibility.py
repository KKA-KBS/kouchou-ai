"""複製の公開範囲（フォーク元 #1285）が、テナント付きのキーでも守られることを確かめる"""

import pytest

from src.services import report_status
from src.tenant import reset_tenant, set_tenant


@pytest.fixture
def as_tenant_a(monkeypatch, tmp_path):
    monkeypatch.setattr(report_status, "STATE_FILE", tmp_path / "report_status.json")
    monkeypatch.setattr(report_status, "save_status", lambda: None)
    monkeypatch.setattr(report_status, "_report_status", {})
    token = set_tenant("tenant-a")
    yield
    reset_tenant(token)


@pytest.mark.parametrize(
    ("own", "other", "expected"),
    [
        ("private", "public", "private"),
        ("public", "private", "unlisted"),
    ],
)
def test_duplicate_follows_the_source_of_own_tenant(as_tenant_a, own, other, expected):
    """同じ slug が別のテナントにあっても、自分のテナントの複製元の公開範囲だけを見る"""
    report_status._report_status.update(
        {
            "tenant-a:source": {"slug": "source", "tenant_id": "tenant-a", "visibility": own},
            "tenant-b:source": {"slug": "source", "tenant_id": "tenant-b", "visibility": other},
        }
    )

    report_status.add_new_report_to_status_from_config("copy", {"question": "q"}, source_slug="source")

    copied = report_status._report_status["tenant-a:copy"]
    assert copied["visibility"] == expected
    assert copied["tenant_id"] == "tenant-a"
