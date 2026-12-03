@echo off
chcp 65001 >nul
set PYTHONUTF8=1
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"
if not exist .venv\Scripts\python.exe call cai-dat.bat
if not exist .venv\Scripts\python.exe exit /b 1
if "%~1"=="" goto ask
.venv\Scripts\python sach_noi.py %*
goto end
:ask
echo Keo tha tep .epub vao cua so nay roi bam Enter:
set /p EPUB=
.venv\Scripts\python sach_noi.py %EPUB%
:end
echo.
pause
