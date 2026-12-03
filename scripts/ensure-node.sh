# Sourced by start.sh and build.sh: makes sure a suitable Node.js is installed.
node_ok() {
  command -v node >/dev/null 2>&1 && node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=12)?0:1)'
}

if ! node_ok; then
  echo "Node.js 22.12 or newer is required. Installing..."
  SUDO=""
  [ "$(id -u)" -ne 0 ] && SUDO="sudo"
  if command -v brew >/dev/null 2>&1; then
    brew install node
  elif command -v apt-get >/dev/null 2>&1; then
    $SUDO apt-get update && $SUDO apt-get install -y nodejs npm
  elif command -v dnf >/dev/null 2>&1; then
    $SUDO dnf install -y nodejs npm
  elif command -v pacman >/dev/null 2>&1; then
    $SUDO pacman -S --needed --noconfirm nodejs npm
  fi
  hash -r
  if ! node_ok; then
    echo "Automatic installation did not provide Node.js 22.12+. Install it from https://nodejs.org and run this script again."
    exit 1
  fi
fi
