@echo off
cd /d "%~dp0"
call .venv\Scripts\python.exe -m pip install -r requirements.txt
echo PIP_DONE
