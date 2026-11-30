@echo off
cd /d "%~dp0"

echo Checking for changes...
git add .

git diff --cached --quiet
if %errorlevel% equ 0 (
    echo.
    echo No new changes to commit. Checking push status...
    git push origin main
    if %errorlevel% neq 0 (
        echo.
        echo [ERROR] Push failed! Please check your internet or GitHub login.
        pause
        exit /b 1
    )
    echo.
    echo Everything is already up to date on GitHub!
    timeout /t 4
    exit /b 0
)

echo.
echo Committing changes...
git commit -m "Update website (%date% %time%)"
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Commit failed!
    pause
    exit /b 1
)

echo.
echo Pushing to GitHub...
git push origin main
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Push failed! Please check your internet or GitHub login.
    pause
    exit /b 1
)

echo.
echo ========================================
echo  Successfully updated on GitHub!
echo ========================================
timeout /t 4
