@echo off
rem Installs the requirements, builds the site and opens it in the browser.
cd /d "%~dp0"
call scripts\ensure-node.bat || exit /b 1
call npm ci || exit /b 1
call npm run aggregate || echo Warning: feeds could not be updated; building without them.
call npm run build || exit /b 1
call npx vite preview --open
