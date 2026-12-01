param([switch]$NoBrowser)
$platformRoot = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $PSScriptRoot))
& (Join-Path $platformRoot 'scripts\abrir.ps1') -NoBrowser:$NoBrowser
