# 停止 run.ps1 启动的两个服务（按端口找进程，不误杀其它 python）

$ports = @(8000, 5173)
foreach ($port in $ports) {
    $connections = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    $processIds = @($connections | Select-Object -ExpandProperty OwningProcess -Unique)
    if (-not $processIds) {
        Write-Host "端口 $port 上没有监听进程"
        continue
    }
    foreach ($procId in $processIds) {
        if (-not $procId) { continue }
        Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
        Write-Host "已停止端口 $port 上的进程 (pid $procId)"
    }
}
