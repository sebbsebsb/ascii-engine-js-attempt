@echo off
rem Double-click to play on Windows. Uses PowerShell, which comes with Windows.
title ASCII Engine
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0windows-server.ps1"
if errorlevel 1 pause
