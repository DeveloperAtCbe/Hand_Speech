@echo off
echo ========================================
echo Starting Assistive Communication Platform
echo ========================================
echo.

cd /d "%~dp0backend"

echo Activating virtual environment...
call ..\venv\Scripts\activate.bat

echo.
echo Starting Flask server...
echo Server will be available at: http://localhost:5000
echo Press Ctrl+C to stop the server
echo.

python app.py

if errorlevel 1 (
    echo.
    echo ERROR: Server failed to start!
    echo.
    pause
)
