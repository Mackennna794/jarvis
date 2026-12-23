# Safe one-step push script for Project J.A.R.V.I.S.
# Checks no .env/secret file is tracked before pushing main to GitHub.
$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

$trackedEnv = git ls-files | Where-Object { $_ -match '(^|/)\.env($|\.)' -and $_ -notmatch '\.env\.example$' }
if ($trackedEnv) {
  throw "ABORT: Refusing to push tracked env file(s): $trackedEnv"
}

git branch -M main
git remote set-url origin https://github.com/Mackennna794/jarvis.git 2>$null
if ($LASTEXITCODE -ne 0) {
  git remote add origin https://github.com/Mackennna794/jarvis.git
}

Write-Host 'Pushing main to https://github.com/Mackennna794/jarvis.git ...' -ForegroundColor Cyan
git push -u origin main
Write-Host 'Done! Enable Settings -> Pages -> Source: GitHub Actions to publish https://mackennna794.github.io/jarvis/' -ForegroundColor Green
