param(
  [string]$Message = "",
  [int]$WatchSeconds = 0
)

$ErrorActionPreference = "Stop"
$Repo = Split-Path -Parent $PSScriptRoot
$SafeRepo = $Repo.Replace("\", "/")

function Invoke-Checkpoint {
  param([string]$Reason)

  Set-Location -LiteralPath $Repo

  $status = git -c safe.directory=$SafeRepo status --short
  if (-not $status) {
    Write-Host "No changes to checkpoint."
    return
  }

  git -c safe.directory=$SafeRepo add app.js index.html styles.css WORKLOG.md RECOVERY.md scripts/checkpoint.ps1 samples

  $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
  if ([string]::IsNullOrWhiteSpace($Reason)) {
    $Reason = "Auto checkpoint"
  }

  git -c safe.directory=$SafeRepo commit -m "$Reason - $timestamp"
  Write-Host "Checkpoint saved: $Reason - $timestamp"
}

if ($WatchSeconds -gt 0) {
  Write-Host "Watching for changes every $WatchSeconds seconds. Press Ctrl+C to stop."
  while ($true) {
    Invoke-Checkpoint -Reason $Message
    Start-Sleep -Seconds $WatchSeconds
  }
}

Invoke-Checkpoint -Reason $Message
