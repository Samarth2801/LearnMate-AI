$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot

Write-Host "=== [1/3] Running Backend Test Suite (pytest) ===" -ForegroundColor Cyan
Set-Location (Join-Path $Root "backend")
& ".\.venv\Scripts\pytest.exe" -v
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`n=== [2/3] Running Frontend Type-Check & Build ===" -ForegroundColor Cyan
Set-Location (Join-Path $Root "frontend")
npm run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`n=== [3/3] Running Karpathy LLM Wiki Linter ===" -ForegroundColor Cyan
Set-Location $Root
& ".\backend\.venv\Scripts\python.exe" ".\scripts\wiki_lint.py"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`nALL HARNESS GATES PASSED." -ForegroundColor Green
