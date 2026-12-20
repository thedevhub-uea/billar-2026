param([ValidateSet("local","lan","online","doctor","status")][string]$Mode = "local")
$ErrorActionPreference = "Stop"
Push-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
try {
  Write-Host "IGNITE $Mode | Ctrl+C para parar / Ctrl+C to stop"
  pnpm "multiplayer:$Mode"
  if ($LASTEXITCODE -ne 0) { throw "IGNITE $Mode" }
} finally {
  Pop-Location
}
