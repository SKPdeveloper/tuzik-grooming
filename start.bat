@echo off
chcp 65001 >nul
echo ========================================
echo    Tuzik Grooming Salon - Start
echo ========================================
echo.

cd /d "%~dp0"

echo Killing old processes...
taskkill /F /IM dotnet.exe 2>nul
taskkill /F /IM node.exe 2>nul
timeout /t 2 /nobreak >nul

echo.
echo [1/2] Starting Backend (Tuzik.Server)...
start "Tuzik Backend" cmd /k "cd Tuzik.Server && dotnet run"

echo [2/2] Starting Frontend (Angular)...
timeout /t 8 /nobreak >nul
start "Tuzik Frontend" cmd /k "cd tuzik.client && npx ng serve --port 4201"

echo.
echo ========================================
echo    Servers starting...
echo ========================================
echo.
echo Backend:  http://localhost:5186
echo Frontend: http://localhost:4201
echo.
echo Test accounts:
echo   Admin:   admin@tuzik.ua / admin123
echo   Groomer: olena@tuzik.ua / groomer123
echo   Client:  ivan@gmail.com / client123
echo.
echo Press any key to exit this window...
pause >nul
