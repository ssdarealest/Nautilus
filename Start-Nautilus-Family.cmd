@echo off
setlocal
cd /d "%~dp0"
if not defined LOCALAPPDATA exit /b 1
if not exist "%LOCALAPPDATA%\Nautilus" mkdir "%LOCALAPPDATA%\Nautilus"
if not exist "%LOCALAPPDATA%\Nautilus" exit /b 1
set "HOST=127.0.0.1"
set "PUBLIC_ORIGIN=http://127.0.0.1:4173"
set "SYNC_DB=%LOCALAPPDATA%\Nautilus\family.sqlite"
set "ALLOW_SIGNUP=1"
echo Local accounts enabled on this computer only. Use separate browser profiles for different users.
call "%~dp0Start-Nautilus.cmd"
