@echo off
rem Makes sure a suitable Node.js is installed.
call :check && exit /b 0
echo Node.js 22.12 or newer is required. Installing...
where winget >nul 2>&1 || goto manual
winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements
set "PATH=%ProgramFiles%\nodejs;%PATH%"
call :check && exit /b 0
:manual
echo Install Node.js from https://nodejs.org, open a new terminal and run this script again.
exit /b 1
:check
where node >nul 2>&1 || exit /b 1
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a===22&&b>=12)?0:1)"
exit /b %errorlevel%
