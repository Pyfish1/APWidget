@echo off

setlocal
set "SRC=%~dp0."
if not defined DEST set "DEST=%LOCALAPPDATA%\Packages\20370everettjf.ScriptWidget_93hpgtfr9gyfj\LocalState\ScriptWidget\Packages\APWidget"

if not exist "%DEST%\" (
    echo ScriptWidget project folder not found:
    echo %DEST%
    echo Create the APWidget project in the ScriptWidget app first.
    exit /b 1
)

robocopy "%SRC%" "%DEST%" /E /XD .git __Build docs /XF *.bat *.mjs *.md .gitignore .scriptwidget-installation main.jsx schedule.js /NJH /NJS /NDL /NP

if %ERRORLEVEL% GEQ 8 (
    echo Copy failed.
    exit /b 1
)

(
    type "%SRC%\schedule.js"
    echo.
    type "%SRC%\main.jsx"
) > "%DEST%\main.jsx"

if errorlevel 1 (
    echo Couldn't write main.jsx.
    exit /b 1
)
echo Copied to the ScriptWidget app (schedule.js + main.jsx combined).
exit /b 0
