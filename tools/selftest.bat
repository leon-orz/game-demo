@echo off
cd /d "%~dp0"
echo Running Flash selftest...
"%~dp0GameCase.exe" --no-sandbox --selftest
timeout /t 2 /nobreak >nul
if exist "%~dp0selftest.json" (
  echo.
  type "%~dp0selftest.json"
) else (
  echo.
  echo selftest.json not found - the app may have failed to start.
)
echo.
pause
