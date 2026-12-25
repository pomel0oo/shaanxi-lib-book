@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动《碛砂重光 · 陕西省图书馆古籍数字修复工坊》...
start "" http://localhost:8766
python -m http.server 8766
