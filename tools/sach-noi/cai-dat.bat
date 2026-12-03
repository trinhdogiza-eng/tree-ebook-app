@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo == Cai dat cong cu Sach noi VieNeu (chi can lam 1 lan) ==
set PY=
where py >nul 2>nul && set PY=py -3
if "%PY%"=="" where python >nul 2>nul && set PY=python
if "%PY%"=="" goto nopy
%PY% -c "import sys; assert sys.version_info >= (3, 10)" 2>nul || goto nopy
if not exist .venv\Scripts\python.exe %PY% -m venv .venv
if not exist .venv\Scripts\python.exe goto nopy
.venv\Scripts\python -m pip install --upgrade pip
.venv\Scripts\python -m pip install -r requirements.txt || goto fail
echo.
echo Da cai xong. Keo tha tep .epub vao tao-sach-noi.bat de bat dau.
pause
exit /b 0
:nopy
echo.
echo Chua co Python (can ban 3.10 tro len). Mo PowerShell va chay lenh:
echo     winget install -e --id Python.Python.3.12
echo (hoac tai tu python.org, nho tick "Add python.exe to PATH"), roi chay lai cai-dat.bat
pause
exit /b 1
:fail
echo.
echo Cai dat loi. Chup man hinh nay gui lai nhe.
pause
exit /b 1
