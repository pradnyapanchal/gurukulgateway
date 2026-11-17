# Automated Nightly ScopeStats Task Scheduler Setup (Windows)
# Run in PowerShell: .\setup_scheduler.ps1

$BackendDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PythonExe = (Get-Command python).Source
$LogFile = Join-Path $BackendDir "scopestats_nightly.log"
$TaskName = "GurukulGateway-NightlyScopeStats"

$ActionCmd = "/c cd /d `"$BackendDir`" && `"$PythonExe`" manage.py compute_scope_stats >> `"$LogFile`" 2>&1"
$Action = New-ScheduledTaskAction -Execute "cmd.exe" -Argument $ActionCmd
$Trigger = New-ScheduledTaskTrigger -Daily -At 2:00AM
$Settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -DontStopIfGoingOnBatteries -AllowStartIfOnBatteries

Register-ScheduledTask -TaskName $TaskName -Action $Action -Trigger $Trigger -Settings $Settings -Force | Out-Null
Write-Host "Registered nightly Windows Scheduled Task '$TaskName' (runs daily at 02:00 AM)." -ForegroundColor Green
Write-Host "Logs will be written to: $LogFile" -ForegroundColor Cyan
