@echo off
rem Run the website and app locally on http://127.0.0.1:4180
set "BUN=C:\Users\Leone\AppData\Local\Programs\@codebufffreebuff-desktop\resources\bun\bun.exe"
cd /d "%~dp0"
if not exist "%BUN%" (
  echo bun was not found. Use the online version: https://site-tkoy1p.freebuff.site
  pause
  exit /b 1
)
start "" "http://127.0.0.1:4180/"
"%BUN%" x vite --host 127.0.0.1 --port 4180 website
pause
