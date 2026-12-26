@echo off
title win-money Web Server
echo ============================================
echo   win-money - Pencatat Keuangan Responsif
echo   Menjalankan server di http://localhost:8090
echo ============================================
start "" "http://localhost:8090"
python -m http.server 8090
pause
