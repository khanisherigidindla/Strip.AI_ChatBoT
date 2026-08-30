@echo off
cd /d "%~dp0"
call npm install --no-audit --no-fund
echo NPM_DONE


z