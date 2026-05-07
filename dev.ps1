# ============================================================================
# Windows PowerShell 开发服务器启动脚本
# ============================================================================
# 使用方法：在 PowerShell 中执行 .\dev.ps1

# 设置环境变量
$env:NODE_ENV = "development"

Write-Host ""
Write-Host "============================================================================" -ForegroundColor Cyan
Write-Host "低空物流调度大屏系统 - 开发服务器启动" -ForegroundColor Cyan
Write-Host "============================================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "环境变量已设置：NODE_ENV=$($env:NODE_ENV)" -ForegroundColor Green
Write-Host ""
Write-Host "正在启动开发服务器..." -ForegroundColor Yellow
Write-Host ""

# 启动开发服务器
& npx tsx watch server/_core/index.ts

# 如果上面的命令失败，显示错误信息
if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "错误：启动失败，错误代码：$LASTEXITCODE" -ForegroundColor Red
    Write-Host ""
    Write-Host "可能的解决方案：" -ForegroundColor Yellow
    Write-Host "1. 确保已安装依赖：npm install --legacy-peer-deps" -ForegroundColor White
    Write-Host "2. 确保 MySQL 服务已启动" -ForegroundColor White
    Write-Host "3. 检查 .env.local 文件是否存在" -ForegroundColor White
    Write-Host ""
    Read-Host "按 Enter 键退出"
}
