@echo off
chcp 65001 > nul
echo Stopping Poultry Slaughterhouse services...

rem Stop Django dev server (python)
taskkill /f /im python.exe >nul 2>&1

rem Stop React dev server (node)
taskkill /f /im node.exe >nul 2>&1

echo Done.
pause


