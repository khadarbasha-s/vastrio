#!/usr/bin/env bash
# ============================================================
#  VASTRIO — Stop all services
#  Usage: bash stop.sh
# ============================================================

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

ROOT="$(cd "$(dirname "$0")" && pwd)"

echo -e "${CYAN}Stopping VASTRIO services...${NC}"
echo ""

stop_pid() {
    local name=$1
    local pidfile=$2
    if [ -f "$pidfile" ]; then
        local pid
        pid=$(cat "$pidfile")
        if kill -0 "$pid" 2>/dev/null; then
            kill "$pid"
            echo -e "${GREEN}✓ $name stopped (PID: $pid)${NC}"
        else
            echo -e "${YELLOW}  $name was not running${NC}"
        fi
        rm -f "$pidfile"
    else
        echo -e "${YELLOW}  No PID file for $name${NC}"
    fi
}

stop_pid "Backend (FastAPI)" "$ROOT/.pids/backend.pid"
stop_pid "Admin Panel"       "$ROOT/.pids/admin.pid"

echo ""
echo -e "${CYAN}Stopping Docker services...${NC}"
if command -v docker >/dev/null 2>&1; then
    cd "$ROOT"
    docker compose stop db redis 2>/dev/null || docker-compose stop db redis 2>/dev/null || true
    echo -e "${GREEN}✓ Docker services stopped${NC}"
fi

echo ""
echo -e "${GREEN}✓ All services stopped.${NC}"
echo ""
