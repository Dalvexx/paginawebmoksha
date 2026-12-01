param([switch]$NoBrowser, [ValidateSet('web','cmr')][string]$Section = 'web')
$ErrorActionPreference = 'Stop'
$platformRoot = Split-Path -Parent $PSScriptRoot
$dataRoot = Join-Path $platformRoot '.local-data'
$webUrl = 'http://127.0.0.1:4174'
$openUrl = if ($Section -eq 'cmr') { 'http://127.0.0.1:4310' } else { $webUrl }

function Test-PlatformReady {
    try {
        $health = Invoke-RestMethod -Uri "$webUrl/api/platform/health" -TimeoutSec 2
        return ($health.application -eq 'moksha-plataforma' -and $health.ready -eq $true)
    } catch { return $false }
}

function Get-Node24 {
    $candidates = @()
    $command = Get-Command node.exe -ErrorAction SilentlyContinue
    if ($command) { $candidates += $command.Source }
    $installed = Join-Path $env:LOCALAPPDATA 'Programs\nodejs'
    if (Test-Path -LiteralPath $installed) {
        $candidates += @(Get-ChildItem -LiteralPath $installed -Directory | ForEach-Object { Join-Path $_.FullName 'node.exe' })
    }
    $candidates += Join-Path $env:USERPROFILE '.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe'
    foreach ($candidate in ($candidates | Select-Object -Unique)) {
        if (Test-Path -LiteralPath $candidate) {
            $version = & $candidate --version
            if ($LASTEXITCODE -eq 0 -and $version -match '^v(\d+)\.' -and [int]$Matches[1] -ge 24) { return $candidate }
        }
    }
    throw 'Se necesita Node.js 24 o posterior para abrir la plataforma Moksha.'
}

$mutex = [System.Threading.Mutex]::new($false, 'Local\MokshaPlatformLauncher')
$locked = $false
try {
    try { $locked = $mutex.WaitOne(15000) } catch [System.Threading.AbandonedMutexException] { $locked = $true }
    if (-not $locked) { throw 'Moksha ya se esta iniciando. Espera unos segundos y vuelve a abrirla.' }
    if (-not (Test-PlatformReady)) {
        $nodePath = Get-Node24
        $busy = @(Get-NetTCPConnection -LocalPort 4173,4174,4310 -State Listen -ErrorAction SilentlyContinue)
        if ($busy.Count) { throw ('No se inicio otra copia: hay un servicio en los puertos ' + (($busy.LocalPort | Sort-Object -Unique) -join ', ') + '. Revisa los registros de Moksha antes de reiniciarlo.') }
        New-Item -ItemType Directory -Path $dataRoot -Force | Out-Null
        $running = Start-Process -FilePath $nodePath -ArgumentList 'scripts/dev.mjs' -WorkingDirectory $platformRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $dataRoot 'dev-sync.log') -RedirectStandardError (Join-Path $dataRoot 'dev-sync-error.log') -PassThru
        $running.Id | Set-Content -LiteralPath (Join-Path $dataRoot 'platform.pid')
        $ready = $false
        for ($attempt = 0; $attempt -lt 50; $attempt++) {
            Start-Sleep -Milliseconds 200
            if (Test-PlatformReady) { $ready = $true; break }
            if ($running.HasExited) { break }
        }
        if (-not $ready) { throw "Moksha no termino de iniciar. Los detalles estan en $dataRoot\dev-sync-error.log" }
        Write-Host 'Moksha iniciada: web y CMR conectados.'
    } else { Write-Host 'Moksha ya esta abierta: se usa la misma plataforma.' }
    if (-not $NoBrowser) { Start-Process $openUrl }
    Write-Host $openUrl
} catch {
    Write-Error $_
    exit 1
} finally {
    if ($locked) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}
