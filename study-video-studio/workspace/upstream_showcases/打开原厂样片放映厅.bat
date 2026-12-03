@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "PY_EXE=C:\Users\Mechrevo\AppData\Local\Programs\Python\Python39\python.exe"
if exist "%PY_EXE%" (
    "%PY_EXE%" "%~dp0start_showcase.py" %*
) else (
    python "%~dp0start_showcase.py" %*
)
if errorlevel 1 (
    echo.
    echo [ERROR] Screening Room exited with error %ERRORLEVEL%.
    pause
)
