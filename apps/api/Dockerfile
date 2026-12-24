FROM python:3.12.16-slim@sha256:d348349087e79cfc52b4a3eda389c62ff9cee8f71f01cafb9e0f4e3e7eb70c14

WORKDIR /app

ARG ENVIRONMENT

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        curl \
        build-essential \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

RUN pip install --no-cache-dir uv==0.13.17

# Copy API package files (context is repository root)
COPY apps/api/pyproject.toml apps/api/requirements.lock apps/api/requirements-dev.lock apps/api/README.md ./

# Copy and install analysis-core package
COPY packages/analysis-core /packages/analysis-core

# ステージングの埋め込みは Titan なので、ローカル埋め込み用の torch は入れない。
# full には embeddings（sentence-transformers と torch）が含まれる。
RUN set -- "/packages/analysis-core[gemini,clustering]" && \
    if [ "$ENVIRONMENT" = "development" ]; then \
        set -- "$@" -r requirements-dev.lock; \
    else \
        set -- "$@" -r requirements.lock; \
    fi && \
    echo "Installing dependencies (ENV=$ENVIRONMENT)" && \
    uv pip install --no-cache --system "$@" "boto3>=1.35.0"

# Copy application source
COPY apps/api/ .

# アプリケーションの実行
EXPOSE 8000
# 本番（Azure など）ではファイル監視（--reload）を使わない。ローカル開発のホットリロードは compose.yaml の command で有効にする
CMD ["python", "-m", "uvicorn", "src.main:app", "--host", "0.0.0.0", "--port", "8000"]
