param([ValidateSet('x86_64','aarch64')][string]$Architecture='x86_64')
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
foreach ($tool in @('node','npm','rustc','cargo')) { Get-Command $tool -ErrorAction Stop | Out-Null }
if (Test-Path package-lock.json) { npm ci } else { npm install }
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run check
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run test
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
$target = "$Architecture-pc-windows-msvc"
npm run build -- --target $target --bundles nsis
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Host "Artefactos esperados: src-tauri/target/$target/release/bundle/"
