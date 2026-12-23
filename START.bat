@echo off
cd /d "%~dp0"
node -e "const [major,minor]=process.versions.node.split('.').map(Number); process.exit(major>22 || major===22 && minor>=13 ? 0 : 1)"
if errorlevel 1 (
 echo Install Node.js 24 LTS, then reopen START.bat.
 pause
 exit /b 1
)
if not exist node_modules\.ready (
 call npm ci --no-audit --no-fund
 if errorlevel 1 (
 echo Check your internet connection and the npm message above.
 pause
 exit /b 1
 )
 echo ready>node_modules\.ready
)
call npm start
pause
