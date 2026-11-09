# Run from the repo root (the folder that contains "frontend"). It builds the site and lists every built file that still contains the loader text.
Set-Location frontend
npm run build
Write-Host "`nFiles that still contain the loader text (admin pages are allowed to appear, /home and the public pages must NOT):" -ForegroundColor Cyan
Get-ChildItem .next\server\app -Recurse -Include *.html,*.rsc,*.js -ErrorAction SilentlyContinue |
  Select-String -Pattern "Getting things ready" -List | ForEach-Object { $_.Path.Replace((Get-Location).Path + '\.next\server\app\', '') }
Write-Host "`nDone." -ForegroundColor Cyan
