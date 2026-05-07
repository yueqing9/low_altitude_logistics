# Windows 启动指南

## 问题

在 Windows 上直接运行 `npm run dev` 会出现错误：
```
'NODE_ENV' 不是内部或外部命令，也不是可运行的程序或批处理文件。
```

这是因为 Windows 命令行不支持 Unix 风格的环境变量设置。

## ✅ 解决方案

### 方案一：使用 Windows 专用命令（推荐）

```bash
npm run dev:windows
```

这个命令已经配置在 `package.json` 中，可以在 Windows 上直接使用。

### 方案二：使用启动脚本

**方法 1 - 使用 PowerShell 脚本（推荐）**

在 PowerShell 中执行：
```powershell
.\dev.ps1
```

**方法 2 - 使用批处理脚本**

直接双击 `dev.bat` 文件，或在命令行执行：
```bash
dev.bat
```

### 方案三：手动设置环境变量

在 PowerShell 中执行：
```powershell
$env:NODE_ENV = "development"
npx tsx watch server/_core/index.ts
```

或在命令提示符中执行：
```bash
set NODE_ENV=development
npx tsx watch server/_core/index.ts
```

## 📋 完整启动步骤

### 1. 启动 MySQL 服务

**PowerShell（管理员）：**
```powershell
Start-Service MySQL80
```

或者在 Windows 服务中手动启动 MySQL。

### 2. 创建数据库

在 MySQL 命令行中执行：
```sql
source init_database.sql;
```

### 3. 创建 .env.local 文件

在项目根目录创建 `.env.local` 文件，内容如下：

```env
# 数据库连接
DATABASE_URL="mysql://root:root@localhost:3306/low_altitude_logistics"

# OAuth 配置（如果需要）
VITE_APP_ID=your_app_id
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://auth.manus.im

# 其他配置
JWT_SECRET=your_jwt_secret_key
OWNER_OPEN_ID=your_owner_id
OWNER_NAME=Your Name
```

### 4. 启动开发服务器

使用以下命令之一：

```bash
# 方案 1：使用 Windows 专用命令（最简单）
npm run dev:windows

# 方案 2：使用 PowerShell 脚本
.\dev.ps1

# 方案 3：使用批处理脚本
dev.bat
```

### 5. 打开浏览器

访问 `http://localhost:3000/`

## 🎯 所有 Windows 专用命令

| 命令 | 说明 |
|------|------|
| `npm run dev:windows` | 启动开发服务器 |
| `npm run build:windows` | 构建生产版本 |
| `npm run start:windows` | 运行生产服务器 |
| `npm run test:windows` | 运行测试 |
| `npm run check:windows` | 检查 TypeScript 类型 |
| `npm run format:windows` | 格式化代码 |
| `npm run db:push:windows` | 数据库迁移 |

## 🐛 常见问题

### Q: 执行脚本时出现"无法加载文件"错误

**A:** 这是 PowerShell 执行策略问题。执行以下命令：

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

然后再运行 `.\dev.ps1`

### Q: 端口 3000 已被占用

**A:** 修改 `server/_core/index.ts` 中的端口号，或杀死占用端口的进程：

```bash
# 查找占用 3000 端口的进程
netstat -ano | findstr :3000

# 杀死进程（替换 PID）
taskkill /PID <PID> /F
```

### Q: MySQL 连接失败

**A:** 检查以下几点：

1. MySQL 服务是否已启动
2. 数据库用户名和密码是否正确（root/root）
3. 数据库是否已创建（执行 `init_database.sql`）
4. `.env.local` 文件中的连接字符串是否正确

### Q: 依赖安装失败

**A:** 使用 `--legacy-peer-deps` 标志：

```bash
npm install --legacy-peer-deps
```

## 📚 更多信息

详见 `WINDOWS_DEPLOYMENT.md` 获取完整的部署指南。

---

**祝您使用愉快！** 🚀
