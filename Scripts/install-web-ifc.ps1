# Download web-ifc (That Open Company) JS module + WASM into wwwroot for local serving
# Run this script from the repository root in PowerShell (Windows)
# This avoids CDN dependency at runtime and ensures reliable IFC geometry loading.

$ErrorActionPreference = 'Stop'
$WEB_IFC_VERSION = '0.0.44'

$libDir = Join-Path -Path $PSScriptRoot -ChildPath "..\wwwroot\lib"
if (-not (Test-Path $libDir)) {
    New-Item -ItemType Directory -Force -Path $libDir | Out-Null
}

Write-Host "Downloading web-ifc@$WEB_IFC_VERSION JS module..."
$jsUrl = "https://unpkg.com/web-ifc@$WEB_IFC_VERSION/web-ifc-api.js"
$jsPath = 'wwwroot\lib\web-ifc-api.js'
try {
    Invoke-WebRequest -Uri $jsUrl -OutFile $jsPath -UseBasicParsing -ErrorAction Stop
    Write-Host "Saved web-ifc-api.js -> $jsPath"
} catch {
    Write-Warning "Failed to download web-ifc-api.js from $jsUrl : $_"
}

Write-Host "Downloading web-ifc@$WEB_IFC_VERSION WASM binary..."
$wasmUrl = "https://unpkg.com/web-ifc@$WEB_IFC_VERSION/web-ifc.wasm"
$wasmPath = 'wwwroot\lib\web-ifc.wasm'
try {
    Invoke-WebRequest -Uri $wasmUrl -OutFile $wasmPath -UseBasicParsing -ErrorAction Stop
    Write-Host "Saved web-ifc.wasm -> $wasmPath"
} catch {
    Write-Warning "Failed to download web-ifc.wasm from $wasmUrl : $_"
}

Write-Host ""
Write-Host "Done. Restart your dev server to serve the new files."
Write-Host "The viewer will prefer these local files over CDN automatically."