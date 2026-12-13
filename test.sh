#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET="${1:-all}"

if [[ -x "$ROOT_DIR/venv/bin/python" ]]; then
  RUFF="$ROOT_DIR/venv/bin/ruff"
  MYPY="$ROOT_DIR/venv/bin/mypy"
  PYTEST="$ROOT_DIR/venv/bin/pytest"
else
  RUFF="ruff"
  MYPY="mypy"
  PYTEST="pytest"
fi

run_backend() {
  echo "==> [backend] Linting (ruff check)..."
  (cd "$ROOT_DIR/backend" && "$RUFF" check .)

  echo "==> [backend] Formatting check (ruff format --check)..."
  (cd "$ROOT_DIR/backend" && "$RUFF" format --check .)

  echo "==> [backend] Typechecking (mypy)..."
  (cd "$ROOT_DIR/backend" && "$MYPY" .)

  echo "==> [backend] Running tests (pytest)..."
  (cd "$ROOT_DIR/backend" && "$PYTEST" -v)
}

run_frontend() {
  echo "==> [frontend] Linting (eslint)..."
  (cd "$ROOT_DIR/frontend" && npm run lint)

  echo "==> [frontend] Typechecking (ngc + tsc)..."
  (cd "$ROOT_DIR/frontend" && npm run typecheck)

  echo "==> [frontend] Running unit tests (vitest)..."
  (cd "$ROOT_DIR/frontend" && npm test -- --watch=false)
}

case "$TARGET" in
  backend)
    run_backend
    ;;
  frontend)
    run_frontend
    ;;
  all)
    run_backend
    run_frontend
    ;;
  *)
    echo "Usage: $0 [all|backend|frontend]" >&2
    exit 2
    ;;
esac

echo "==> All checks passed!"
