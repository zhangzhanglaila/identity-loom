# IdentityLoom 一键启动（本机原生运行，不需要 Docker / Neo4j）
#
#   .\run.ps1     启动后端(8000) + 前端(5173)
#   .\stop.ps1    停止两个进程
#
# 首次运行会自动创建 backend\.venv 并安装依赖。

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backend = Join-Path $root 'backend'
$frontend = Join-Path $root 'frontend'
$venv = Join-Path $backend '.venv'
$python = Join-Path $venv 'Scripts\python.exe'

function Assert-Ok([string]$what) {
    if ($LASTEXITCODE -ne 0) { throw "$what 失败（exit code $LASTEXITCODE），请检查上方的报错信息。" }
}

if (-not (Test-Path $python)) {
    Write-Host '[1/4] 创建 Python 虚拟环境 backend\.venv ...'
    python -m venv $venv
    Assert-Ok '创建虚拟环境'
}

Write-Host '[2/4] 安装后端依赖 ...'
& $python -m pip install --disable-pip-version-check --quiet -r (Join-Path $backend 'requirements.txt')
Assert-Ok '安装后端依赖'

Write-Host '[3/4] 启动后端 http://127.0.0.1:8000 ...'
Start-Process -FilePath $python `
    -ArgumentList '-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', '8000' `
    -WorkingDirectory $backend

Write-Host '[4/4] 启动前端 http://127.0.0.1:5173 ...'
Start-Process -FilePath $python `
    -ArgumentList '-m', 'http.server', '5173', '--bind', '127.0.0.1' `
    -WorkingDirectory $frontend

Start-Sleep -Seconds 2
Write-Host ''
Write-Host '  前端    http://127.0.0.1:5173'
Write-Host '  接口文档 http://127.0.0.1:8000/docs'
Write-Host '  数据库   data\private\identity-loom.sqlite3'
Write-Host ''
Write-Host '  停止运行： .\stop.ps1'
