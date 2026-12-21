@echo off
cd /d "%~dp0"
node herramientas\raton.cjs
if errorlevel 1 pause
