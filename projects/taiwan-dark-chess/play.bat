@echo off
chcp 65001 >nul
title 台灣暗棋 · 乾坤對弈 - 啟動器
echo.
echo =======================================================
echo   🀄 台灣暗棋 · 乾坤對弈 (Taiwanese Dark Chess)
echo =======================================================
echo.
echo 正在為您啟動遊戲...

cd /d "%~dp0"

:: 檢查是否有 Python
where python >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] 檢測到 Python 環境，啟動本地 Web 伺服器 (連接埠: 8080)...
    echo 正在開啟瀏覽器：http://localhost:8080
    start "" http://localhost:8080
    python -m http.server 8080
) else (
    echo [提示] 直接以預設瀏覽器開啟 index.html...
    start "" "%~dp0index.html"
)
