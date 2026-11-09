$ErrorActionPreference = 'Stop'

$stdout = Join-Path $env:RUNNER_TEMP 'boss-battle-run-stdout.log'
$stderr = Join-Path $env:RUNNER_TEMP 'boss-battle-run-stderr.log'
$launcher = Start-Process -FilePath $env:ComSpec -ArgumentList '/d', '/c', 'run.bat' -WorkingDirectory (Get-Location).Path -RedirectStandardOutput $stdout -RedirectStandardError $stderr -PassThru -WindowStyle Hidden

$success = $false
try {
  $deadline = (Get-Date).AddSeconds(55)
  while ((Get-Date) -lt $deadline) {
    $launcher.Refresh()
    if ($launcher.HasExited) { throw "run.bat exited early with code $($launcher.ExitCode)" }

    try {
      $health = Invoke-RestMethod -Uri 'http://127.0.0.1:3001/api/health' -TimeoutSec 2
      $page = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:5173/' -TimeoutSec 2
      if ($health.status -eq 'ok' -and $health.phase -eq 'mvp2.6' -and
          $health.inputMode -eq 'simulation' -and $page.StatusCode -eq 200) {
        $success = $true
        Write-Host '[smoke-windows] run.bat started both services successfully.'
        break
      }
    } catch {
      # Services may still be starting. Retry until the deadline.
    }
    Start-Sleep -Milliseconds 350
  }
  if (-not $success) { throw 'run.bat failed to start Backend and Frontend within 55 seconds.' }
} finally {
  if (-not $success) {
    Write-Host '[smoke-windows] Launcher stdout:'
    if (Test-Path $stdout) { Get-Content $stdout -Tail 100 }
    Write-Host '[smoke-windows] Launcher stderr:'
    if (Test-Path $stderr) { Get-Content $stderr -Tail 100 }
  }
  & taskkill.exe /PID $launcher.Id /T /F 2>$null | Out-Null
}
