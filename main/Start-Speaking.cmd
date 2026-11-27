@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js 24 or newer is required.
  pause
  exit /b 1
)
node.exe -e "try { require('node:sqlite'); } catch { process.exit(1); }" >nul 2>nul
if errorlevel 1 (
  echo Please install Node.js 24 or newer for local accounts.
  pause
  exit /b 1
)
node.exe speaking-server.mjs
if errorlevel 1 pause
