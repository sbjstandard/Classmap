# Download web-ifc-viewer and web-ifc.wasm into wwwroot for local serving
# Run this script from the repository root in PowerShell (Windows)

$ErrorActionPreference = 'Stop'

$libDir = Join-Path -Path $PSScriptRoot -ChildPath "..\wwwroot\lib" | Resolve-Path -ErrorAction Ignore
if (-not $libDir) {
    New-Item -ItemType Directory -Force -Path "wwwroot\lib" | Out-Null
}

Write-Host "Downloading web-ifc-viewer (module)..."
$viewerUrl = 'https://cdn.jsdelivr.net/npm/web-ifc-viewer@latest/dist/index.es.js'
$viewerPath = 'wwwroot\lib\web-ifc-viewer.js'
try {
    Invoke-WebRequest -Uri $viewerUrl -OutFile $viewerPath -UseBasicParsing -ErrorAction Stop
    Write-Host "Saved web-ifc-viewer -> $viewerPath"
} catch {
    Write-Warning "Failed to download web-ifc-viewer from $viewerUrl: $_"
}

Write-Host "Downloading web-ifc.wasm (WASM)..."
$wasmUrl = 'https://unpkg.com/web-ifc@0.0.38/web-ifc.wasm'
$wasmPath = 'wwwroot\web-ifc.wasm'
try {
    Invoke-WebRequest -Uri $wasmUrl -OutFile $wasmPath -UseBasicParsing -ErrorAction Stop
    Write-Host "Saved web-ifc.wasm -> $wasmPath"
} catch {
    Write-Warning "Failed to download web-ifc.wasm from $wasmUrl: $_"
}

Write-Host "Done. If downloads succeeded, restart your dev server to serve the new files."