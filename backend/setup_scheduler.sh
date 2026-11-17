#!/usr/bin/env bash
# Automated Nightly ScopeStats Cron Setup (Linux / Production Server)
# Run: bash setup_scheduler.sh

set -e
BACKEND_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PYTHON_BIN="$(command -v python3 || command -v python)"
LOG_FILE="$BACKEND_DIR/scopestats_nightly.log"
CRON_CMD="0 2 * * * cd \"$BACKEND_DIR\" && \"$PYTHON_BIN\" manage.py compute_scope_stats >> \"$LOG_FILE\" 2>&1"

( crontab -l 2>/dev/null | grep -v "compute_scope_stats" || true; echo "$CRON_CMD" ) | crontab -
echo "Installed nightly cron job (02:00 AM daily): $CRON_CMD"
