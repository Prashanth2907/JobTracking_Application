# Starts the local MySQL 8.0.43 Community Server instance on localhost:3306
$mysqld = "D:\tools\mysql-8.0.43-winx64\bin\mysqld.exe"
$myIni = "D:\tools\mysql-8.0.43-winx64\my.ini"

if (-not (Test-Path $mysqld)) {
    Write-Error "MySQL binary not found at $mysqld"
    exit 1
}

$running = Get-Process -Name "mysqld" -ErrorAction SilentlyContinue
if ($running) {
    Write-Host "MySQL 8.0.43 is already running (PID: $($running.Id))." -ForegroundColor Green
    exit 0
}

Write-Host "Starting MySQL 8.0.43 Community Server on localhost:3306..." -ForegroundColor Cyan
Start-Process -FilePath $mysqld -ArgumentList "--defaults-file=`"$myIni`"" -WindowStyle Minimized
Start-Sleep -Seconds 3
if (Test-NetConnection -ComputerName 127.0.0.1 -Port 3306 -InformationLevel Quiet -WarningAction SilentlyContinue) {
    Write-Host "MySQL 8.0.43 is listening on localhost:3306." -ForegroundColor Green
} else {
    Write-Warning "MySQL is still starting up. Check D:\tools\mysql-data\*.err if port 3306 does not open shortly."
}
