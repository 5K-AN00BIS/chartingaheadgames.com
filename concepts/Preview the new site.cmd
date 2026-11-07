@echo off
rem Double-click to preview the draft site on this PC and on your phone (same Wi-Fi). Close this window to stop it.
rem If Windows asks whether Node.js may use the network, allow it on Private networks only.
node "%~dp0_build\preview.js" "%~dp0trailhead-v2" 8848
pause
