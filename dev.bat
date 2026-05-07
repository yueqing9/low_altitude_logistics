@echo off
REM ============================================================================
REM Windows 开发服务器启动脚本
REM ============================================================================
REM 使用方法：双击此文件或在命令行执行 dev.bat

setlocal enabledelayedexpansion

REM 设置环境变量
set NODE_ENV=development

REM 启动开发服务器
echo.
echo ============================================================================
echo 低空物流调度大屏系统 - 开发服务器启动
echo ============================================================================
echo.
echo 环境变量已设置：NODE_ENV=%NODE_ENV%
echo.
echo 正在启动开发服务器...
echo.

REM 执行启动命令
call npx tsx watch server/_core/index.ts

REM 如果上面的命令失败，尝试使用 npm 脚本
if errorlevel 1 (
    echo.
    echo 尝试使用 npm 脚本启动...
    call npm run dev:windows
)

pause
