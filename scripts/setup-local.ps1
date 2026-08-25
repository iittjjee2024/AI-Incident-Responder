$SOURCE = $PSScriptRoot | Split-Path -Parent
$TARGET = "C:\Dev\NVIDIA_HACK"

Write-Host "Setting up local development environment..." -ForegroundColor Cyan
Write-Host "  Source: $SOURCE"
Write-Host "  Target: $TARGET"
Write-Host ""

if (-not (Test-Path $TARGET)) {
    New-Item -ItemType Directory -Path $TARGET -Force | Out-Null
}

Write-Host "Copying project files..." -ForegroundColor Yellow
$exclude = @("node_modules", "dist", ".git")
Get-ChildItem -Path $SOURCE -Exclude $exclude | Copy-Item -Destination $TARGET -Recurse -Force

Write-Host "Installing dependencies..." -ForegroundColor Yellow
Set-Location $TARGET
npm install

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "Setup complete!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Development directory: $TARGET" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Commands:" -ForegroundColor White
    Write-Host "  cd $TARGET"
    Write-Host "  npm run dev:agent     # Start the agent backend"
    Write-Host "  npm run dev:ui        # Start the UI dashboard (in another terminal)"
    Write-Host ""
    Write-Host "Then open http://localhost:3000 and click 'Simulate Alert'"
} else {
    Write-Host "npm install failed!" -ForegroundColor Red
}
