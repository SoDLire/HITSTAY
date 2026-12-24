@echo off
rem Double-clic : demarre le jeu et ouvre le navigateur quand il est pret.
cd /d "%~dp0"
if not defined PORT set PORT=3000
set URL=http://localhost:%PORT%
curl -s -o nul -m 10 %URL% && (start "" %URL% & exit /b)
if not exist node_modules call npm install || (pause & exit /b 1)
start "" /b powershell -NoProfile -Command "for ($i = 0; $i -lt 60; $i++) { try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 30 $env:URL | Out-Null; Start-Process $env:URL; break } catch { Start-Sleep 1 } }"
echo Le jeu va s'ouvrir dans ton navigateur. Laisse cette fenetre ouverte pendant que tu joues.
call npm run dev
pause
