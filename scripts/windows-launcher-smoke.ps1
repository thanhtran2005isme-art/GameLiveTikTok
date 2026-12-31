$ErrorActionPreference = 'Stop'

node --test scripts/voice-archive.test.mjs
if ($LASTEXITCODE -ne 0) { throw 'Windows bzip2 voice archive test failed.' }

$stdout = Join-Path $env:RUNNER_TEMP 'tarot-run-stdout.log'
$stderr = Join-Path $env:RUNNER_TEMP 'tarot-run-stderr.log'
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

  # Validate the Tarot route and the real SQLite-backed history endpoint.
  $overlay = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:5173/tarot-live' -TimeoutSec 5
  $history = Invoke-RestMethod -Uri 'http://127.0.0.1:3001/api/tarot/history' -TimeoutSec 5
  if ($overlay.StatusCode -ne 200 -or $null -eq $history.acceptedEvents -or $null -eq $history.readings) {
    $success = $false
    throw 'Tarot overlay route or SQLite history endpoint is unavailable.'
  }
  if (-not (Test-Path 'data/tarot.sqlite')) {
    $success = $false
    throw 'Default Tarot SQLite file was not created.'
  }
  Write-Host '[smoke-windows] Tarot overlay and SQLite history endpoint available.'

  # The supervisor must save diagnostics locally, even when running through CMD.
  $sessionLog = Join-Path (Get-Location).Path 'logs/dev-session.log'
  if (-not (Test-Path $sessionLog)) {
    $success = $false
    throw 'Launcher did not create logs/dev-session.log.'
  }
  $logText = Get-Content $sessionLog -Raw
  if ($logText -notmatch 'Backend ready: MVP 2.6 / Simulation Mode') {
    $success = $false
    throw 'Launcher diagnostics are missing the Backend readiness confirmation.'
  }

  # Guard against accidentally reintroducing the zero-code exit-before-pause bug.
  $batchText = Get-Content 'run.bat' -Raw
  if ($batchText.Contains('if "%APP_EXIT_CODE%"=="0" exit /b 0') -or
      $batchText -notmatch 'pause >nul') {
    $success = $false
    throw 'run.bat can close before showing its exit diagnostic.'
  }
  Write-Host '[smoke-windows] Diagnostic log and persistent error display checks passed.'
} finally {
  if (-not $success) {
    Write-Host '[smoke-windows] Launcher stdout:'
    if (Test-Path $stdout) { Get-Content $stdout -Tail 100 }
    Write-Host '[smoke-windows] Launcher stderr:'
    if (Test-Path $stderr) { Get-Content $stderr -Tail 100 }
  }
  & taskkill.exe /PID $launcher.Id /T /F 2>$null | Out-Null
}
