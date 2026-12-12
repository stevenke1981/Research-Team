@echo off
chcp 65001 >nul
title 台灣暗棋 · 乾坤對弈
cd /d "%~dp0projects\taiwan-dark-chess"
call play.bat
