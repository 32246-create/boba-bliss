# Boba Bliss — Start Backend & Frontend
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$nodeDir = Join-Path (Split-Path -Parent $root) ".tools\node-v22.14.0-win-x64"
if (Test-Path $nodeDir) { $env:PATH = "$nodeDir;$env:PATH" }

Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\backend'; python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\frontend'; `$env:PATH='$nodeDir;'+`$env:PATH; npm.cmd run dev -- --port 5173"
Write-Host "Boba Bliss started! Storefront: http://localhost:5173 | API: http://127.0.0.1:8000"
