@echo off
cd /d "%~dp0"
start "" http://localhost:8520
python serve.py 8520
