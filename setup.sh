#!/usr/bin/env bash
# ============================================================
#  VASTRIO — One-time setup script
#  Run this ONCE before starting the application.
#  Usage: bash setup.sh
# ============================================================

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${CYAN}"
echo "  ██╗   ██╗ █████╗ ███████╗████████╗██████╗ ██╗ ██████╗ "
echo "  ██║   ██║██╔══██╗██╔════╝╚══██╔══╝██╔══██╗██║██╔═══██╗"
echo "  ██║   ██║███████║███████╗   ██║   ██████╔╝██║██║   ██║"
echo "  ╚██╗ ██╔╝██╔══██║╚════██║   ██║   ██╔══██╗██║██║   ██║"
echo "   ╚████╔╝ ██║  ██║███████║   ██║   ██║  ██║██║╚██████╔╝"
echo "    ╚═══╝  ╚═╝  ╚═╝╚══════╝   ╚═╝   ╚═╝  ╚═╝╚═╝ ╚═════╝ "
echo -e "${NC}"
echo -e "${YELLOW}  Fashion Marketplace — Setup${NC}"
echo "  ─────────────────────────────────────"
echo ""

# ── 1. Check requirements ─────────────────────────────────
echo -e "${CYAN}[1/5] Checking system requirements...${NC}"

command -v python3.12 >/dev/null 2>&1 || command -v python3 >/dev/null 2>&1 || { echo -e "${RED}✗ python3 not found. Install Python 3.11+${NC}"; exit 1; }
command -v node >/dev/null 2>&1    || { echo -e "${RED}✗ node not found. Install Node.js 20+${NC}"; exit 1; }
command -v npm >/dev/null 2>&1     || { echo -e "${RED}✗ npm not found.${NC}"; exit 1; }
command -v docker >/dev/null 2>&1  || { echo -e "${YELLOW}⚠ Docker not found — start PostgreSQL and Redis manually.${NC}"; }

echo -e "${GREEN}✓ System requirements OK${NC}"

# ── 2. Backend — Python venv ──────────────────────────────
echo ""
echo -e "${CYAN}[2/5] Setting up Python virtual environment...${NC}"

cd "$(dirname "$0")/backend"

# Prefer Python 3.12 — pydantic-core has no wheels for Python 3.14 yet
PYTHON_BIN="python3.12"
command -v python3.12 >/dev/null 2>&1 || PYTHON_BIN="python3"
echo -e "  Using: $($PYTHON_BIN --version)"

if [ ! -d "venv" ]; then
    # Find virtualenv (ensurepip is missing from python3.12 on this system)
    VENV_CMD=""
    for v in /usr/local/py-utils/bin/virtualenv /usr/bin/virtualenv /usr/local/bin/virtualenv; do
        [ -x "$v" ] && VENV_CMD="$v" && break
    done
    command -v virtualenv >/dev/null 2>&1 && VENV_CMD="virtualenv"

    if [ -n "$VENV_CMD" ]; then
        $VENV_CMD -p "$PYTHON_BIN" venv --quiet
    else
        $PYTHON_BIN -m venv venv
    fi
    echo -e "${GREEN}✓ venv created at backend/venv (Python 3.12)${NC}"
else
    echo -e "${GREEN}✓ venv already exists${NC}"
fi

# Activate venv and install all dependencies
source venv/bin/activate
echo -e "${CYAN}  Installing Python packages into venv...${NC}"
pip install --upgrade pip --quiet
pip install -r requirements.txt --quiet
echo -e "${GREEN}✓ Backend dependencies installed in venv${NC}"
deactivate

# ── 3. Admin panel — npm install ──────────────────────────
echo ""
echo -e "${CYAN}[3/5] Installing admin panel dependencies...${NC}"
cd "../admin-panel"
npm install --silent
echo -e "${GREEN}✓ Admin panel dependencies installed${NC}"

# ── 4. Mobile app — npm install ───────────────────────────
echo ""
echo -e "${CYAN}[4/5] Installing mobile app dependencies...${NC}"
cd "../mobile-app"
npm install --silent
echo -e "${GREEN}✓ Mobile app dependencies installed${NC}"

# ── 5. Environment file ───────────────────────────────────
echo ""
echo -e "${CYAN}[5/5] Checking environment configuration...${NC}"
cd "../backend"

if [ ! -f ".env" ]; then
    cp .env.example .env
    echo -e "${YELLOW}⚠ .env created from .env.example — please review backend/.env${NC}"
else
    echo -e "${GREEN}✓ backend/.env already exists${NC}"
fi

# ── Done ──────────────────────────────────────────────────
echo ""
echo -e "${GREEN}════════════════════════════════════════${NC}"
echo -e "${GREEN}  ✓ Setup complete!${NC}"
echo -e "${GREEN}════════════════════════════════════════${NC}"
echo ""
echo -e "  Next step: ${CYAN}bash start.sh${NC}"
echo ""
