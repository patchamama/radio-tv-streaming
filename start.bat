@echo off
rem Serves the latest build and opens it in the browser.
cd /d "%~dp0"
if not exist dist\index.html goto build
if not exist node_modules goto build
call scripts\ensure-node.bat || exit /b 1
call npx vite preview --open
exit /b %errorlevel%
:build
echo No build found. Running build.bat first.
call build.bat
