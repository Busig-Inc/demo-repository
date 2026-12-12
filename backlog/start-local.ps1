$ErrorActionPreference = 'Stop'
$mutex = [System.Threading.Mutex]::new($false, 'Local\ProjectAgents-SharedBacklog')
$locked = $false
try {
    try { $locked = $mutex.WaitOne(0) } catch [System.Threading.AbandondedMutexException] { $locked = $true }
    if (-not $locked) { exit 0 }
    $runtimeRoot = $PSScriptRoot
    $node = Join-Path $env:ProgramFiles 'nodejs\node.exe'
    while ($true) {
        try {
            $health = Invoke-RestMethod 'http://127.0.0.1:5687/healthz' -TimeoutSec 2
            if ($health.service -eq 'backlog-sync') { exit 0 }
        } catch { }
        $arguments = @(('"' + (Join-Path $runtimeRoot 'app\run.mjs') + '"'), ('"' + (Join-Path $runtimeRoot 'config.json') + '"'))
        $service = Start-Process -FilePath $node -ArgumentList $arguments -WorkingDirectory $runtimeRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $runtimeRoot 'startup.log') -RedirectStandardError (Join-Path $runtimeRoot 'startup-error.log')
        $service.WaitForExit()
        Start-Sleep -Seconds 10
    }
} finally {
    if ($locked) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}
