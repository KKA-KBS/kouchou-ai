"""このフォークで閉じているフォーク元の機能が、閉じたままであることを確かめる"""

import pytest
from fastapi.testclient import TestClient

from src.fork_features import enforce_fork_config, is_disabled_route
from src.main import app
from src.services.llm_provider import apply_server_llm_settings


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("POST", "/admin/reports/some-report/ponchie"),
        ("GET", "/admin/v1/reports"),
        ("GET", "/admin/v1/reports/some-report/status"),
    ],
)
def test_disabled_routes(method, path):
    assert is_disabled_route(method, path)


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("GET", "/admin/reports"),
        ("GET", "/admin/reports/some-report/json"),
        ("GET", "/admin/reports/ponchie/config"),
        ("GET", "/admin/reports/some-report/ponchie"),
    ],
)
def test_other_routes_stay_open(method, path):
    assert not is_disabled_route(method, path)


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("POST", "/admin/reports/some-report/ponchie"),
        ("GET", "/admin/v1/reports"),
    ],
)
def test_disabled_routes_return_404_before_auth(method, path):
    # 管理キーが無くても、認証の前に 404 で返す（機能があること自体を見せない）
    response = TestClient(app).request(method, path)
    assert response.status_code == 404


def test_original_comments_are_never_published():
    assert enforce_fork_config({"enable_original_comments": True})["enable_original_comments"] is False
    config = apply_server_llm_settings({"provider": "openai", "enable_original_comments": True})
    assert config["enable_original_comments"] is False
