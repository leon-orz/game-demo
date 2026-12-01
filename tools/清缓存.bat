@echo off
cd /d "%~dp0"
echo 正在清理缓存（不影响登录 cookie）...
rd /s /q "data\Cache" 2>nul
rd /s /q "data\Code Cache" 2>nul
rd /s /q "data\GPUCache" 2>nul
rd /s /q "data\blob_storage" 2>nul
rd /s /q "data\Service Worker" 2>nul
echo 完成。
timeout /t 2 /nobreak >nul
