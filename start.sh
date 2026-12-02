#!/usr/bin/env bash
# ============================================================
#  VASTRIO — Master run script
#  Starts the complete application stack.
#  Usage: bash start.sh
# ============================================================

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

ROOT="$(cd "$(dirname "$0")" && pwd)"

echo -e "${CYAN}"
echo "  ██╗   ██╗ █████╗ ███████╗████████╗██████╗ ██╗ ██████╗ "
echo "  ██║   ██║██╔══██╗██╔════╝╚══██╔══╝██╔══██╗██║██╔═══██╗"
echo "  ██║   ██║███████║███████╗   ██║   ██████╔╝██║██║   ██║"
echo "  ╚██╗ ██╔╝██╔══██║╚════██║   ██║   ██╔══██╗██║██║   ██║"
echo "   ╚████╔╝ ██║  ██║███████║   ██║   ██║  ██║██║╚██████╔╝"
echo "    ╚═══╝  ╚═╝  ╚═╝╚══════╝   ╚═╝   ╚═╝  ╚═╝╚═╝ ╚═════╝ "
echo -e "${NC}"
echo -e "${YELLOW}  Fashion Marketplace — Starting Services${NC}"
echo "  ─────────────────────────────────────────"
echo ""

# ── Check venv exists ─────────────────────────────────────
if [ ! -d "$ROOT/backend/venv" ]; then
    echo -e "${RED}✗ Python venv not found. Run setup first:${NC}"
    echo "    bash setup.sh"
    exit 1
fi

# ── 1. Start Docker services (PostgreSQL + Redis) ─────────
echo -e "${CYAN}[1/4] Starting Docker services (PostgreSQL + Redis)...${NC}"

if command -v docker >/dev/null 2>&1 && command -v docker-compose >/dev/null 2>&1; then
    cd "$ROOT"
    docker-compose up -d db redis
    echo -e "${GREEN}✓ PostgreSQL and Redis started via Docker${NC}"
    echo "  Waiting 3s for services to be ready..."
    sleep 3
elif command -v docker >/dev/null 2>&1; then
    cd "$ROOT"
    docker compose up -d db redis
    echo -e "${GREEN}✓ PostgreSQL and Redis started via Docker${NC}"
    echo "  Waiting 3s for services to be ready..."
    sleep 3
else
    echo -e "${YELLOW}⚠ Docker not found — assuming PostgreSQL and Redis are already running.${NC}"
fi

# ── 2. Run Alembic migrations ─────────────────────────────
echo ""
echo -e "${CYAN}[2/4] Running database migrations...${NC}"
cd "$ROOT/backend"
source venv/bin/activate
alembic upgrade head
echo -e "${GREEN}✓ Database migrations applied${NC}"

# ── 3. Start FastAPI backend ──────────────────────────────
echo ""
echo -e "${CYAN}[3/4] Starting FastAPI backend (port 8000)...${NC}"
cd "$ROOT/backend"
# Already in venv from step 2
nohup uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload \
    > "$ROOT/logs/backend.log" 2>&1 &
BACKEND_PID=$!
echo $BACKEND_PID > "$ROOT/.pids/backend.pid"
echo -e "${GREEN}✓ Backend started (PID: $BACKEND_PID)${NC}"
echo "  API docs:  http://localhost:8000/docs"
echo "  Logs:      $ROOT/logs/backend.log"
deactivate

# ── 4. Start Admin Panel ──────────────────────────────────
echo ""
echo -e "${CYAN}[4/4] Starting Admin Panel (port 3000)...${NC}"
cd "$ROOT/admin-panel"
nohup npm run dev -- --port 3000 \
    > "$ROOT/logs/admin.log" 2>&1 &
ADMIN_PID=$!
echo $ADMIN_PID > "$ROOT/.pids/admin.pid"
echo -e "${GREEN}✓ Admin panel started (PID: $ADMIN_PID)${NC}"
echo "  Admin URL: http://localhost:3000"
echo "  Logs:      $ROOT/logs/admin.log"

# ── Summary ───────────────────────────────────────────────
echo ""
echo -e "${GREEN}════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}${BOLD}  ✓ All services running!${NC}"
echo -e "${GREEN}════════════════════════════════════════════════════${NC}"
echo ""
echo -e "  ${BOLD}Backend API:${NC}   ${CYAN}http://localhost:8000${NC}"
echo -e "  ${BOLD}API Docs:${NC}      ${CYAN}http://localhost:8000/docs${NC}"
echo -e "  ${BOLD}Admin Panel:${NC}   ${CYAN}http://localhost:3000${NC}"
echo ""
echo -e "  ${YELLOW}Mobile App (run in a separate terminal):${NC}"
echo -e "    cd mobile-app && npx expo start"
echo "    Then press 'a' for Android, 'i' for iOS, or scan the QR code."
echo ""
echo -e "  ${YELLOW}To stop all services:${NC}"
echo -e "    bash stop.sh"
echo ""
