@echo off
cd /d "%~dp0"
call windows\compilar.cmd
if errorlevel 1 (
 pause
 exit /b 1
)
start "" "%~dp0publicado\Pocket Chaos.exe"
