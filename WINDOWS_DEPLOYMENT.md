# 低空物流调度大屏系统 - Windows 本地部署教程

> 本教程专为 **Windows 系统** 优化，使用 **root/root** 数据库凭证

## 📋 系统要求

在开始部署前，请确保您的 Windows 计算机满足以下要求：

| 组件 | 版本要求 | 下载链接 |
|------|---------|--------|
| Node.js | >= 18.0.0 | https://nodejs.org/ |
| MySQL | >= 8.0 | https://dev.mysql.com/downloads/mysql/ |
| Git | >= 2.0（可选） | https://git-scm.com/ |

## 🚀 快速开始（10分钟）

### 第一步：准备项目文件

#### 方式一：使用 Git（推荐）
```bash
# 打开 PowerShell 或 CMD
git clone <项目仓库地址> low_altitude_logistics
cd low_altitude_logistics
```

#### 方式二：直接下载
1. 下载项目 ZIP 文件
2. 解压到本地目录（例如：`C:\Users\YourName\low_altitude_logistics`）
3. 打开 PowerShell，进入项目目录：
```bash
cd C:\Users\YourName\low_altitude_logistics
```

### 第二步：安装 Node.js 依赖

```bash
# 使用 npm 安装依赖（npm 随 Node.js 自动安装）
npm install

# 或使用 pnpm（更快，需要先安装）
npm install -g pnpm
pnpm install
```

### 第三步：启动 MySQL 服务

#### 3.1 检查 MySQL 是否已安装

打开 PowerShell（以管理员身份运行），执行：

```bash
# 检查 MySQL 服务
Get-Service MySQL80
```

如果看到 `Status : Running`，说明 MySQL 已运行，跳到第 3.3 步。

#### 3.2 启动 MySQL 服务

```bash
# 以管理员身份运行 PowerShell，执行：
Start-Service MySQL80

# 或使用 net 命令
net start MySQL80
```

#### 3.3 验证 MySQL 连接

```bash
# 打开 MySQL 命令行客户端
# 方式一：使用 mysql 命令（需要 MySQL 在 PATH 中）
mysql -u root -p

# 方式二：使用完整路径（根据您的 MySQL 安装位置调整）
"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p

# 输入密码：root
# 成功连接后，输入 EXIT; 退出
```

### 第四步：创建数据库和导入数据

#### 4.1 创建数据库

打开 PowerShell，执行以下命令：

```bash
# 使用 mysql 命令创建数据库
mysql -u root -proot -e "CREATE DATABASE low_altitude_logistics CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 验证数据库是否创建成功
mysql -u root -proot -e "SHOW DATABASES;" | findstr low_altitude_logistics
```

#### 4.2 导入 SQL 文件

项目文件夹中已包含数据库 SQL 文件。执行以下命令导入：

```bash
# 进入项目目录
cd C:\Users\YourName\low_altitude_logistics

# 导入 SQL 文件到数据库
mysql -u root -proot low_altitude_logistics < drizzle/0000_shiny_carmella_unuscione.sql

# 导入示例数据
mysql -u root -proot low_altitude_logistics < scripts/seed-data.sql
```

如果上述命令不工作，使用 MySQL Workbench 或 MySQL Command Line Client GUI：

1. 打开 MySQL Command Line Client
2. 输入密码：`root`
3. 执行以下命令：

```sql
-- 创建数据库
CREATE DATABASE low_altitude_logistics CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 使用数据库
USE low_altitude_logistics;

-- 导入表结构（复制 drizzle/0000_shiny_carmella_unuscione.sql 的内容粘贴到这里）
-- 或使用 source 命令
source C:\Users\YourName\low_altitude_logistics\drizzle\0000_shiny_carmella_unuscione.sql;
```

### 第五步：配置环境变量

在项目根目录创建 `.env.local` 文件：

1. 在项目文件夹中右键 → 新建 → 文本文档
2. 重命名为 `.env.local`（注意前面有点）
3. 用记事本打开，添加以下内容：

```env
# 数据库连接字符串（Windows 本地 MySQL）
DATABASE_URL="mysql://root:root@localhost:3306/low_altitude_logistics"

# JWT 密钥（可以是任意随机字符串）
JWT_SECRET="your_jwt_secret_key_12345_change_this"

# OAuth 配置（本地开发可使用默认值）
VITE_APP_ID="local_app_id"
OAUTH_SERVER_URL="https://api.manus.im"
VITE_OAUTH_PORTAL_URL="https://manus.im/login"

# 所有者信息
OWNER_OPEN_ID="local_owner"
OWNER_NAME="Local Owner"
```

**保存文件。**

### 第六步：启动开发服务器

在 PowerShell 中执行：

```bash
# 确保在项目根目录
cd C:\Users\YourName\low_altitude_logistics

# 启动开发服务器
npm run dev

# 或使用 pnpm
pnpm dev
```

您应该看到类似的输出：

```
> low_altitude_logistics@1.0.0 dev
> tsx watch server/_core/index.ts

[2026-05-07T10:00:00.000Z] Server running on http://localhost:3000/
```

### 第七步：打开浏览器

1. 打开浏览器（Chrome、Edge、Firefox 等）
2. 访问：`http://localhost:3000`
3. 您应该看到完整的物流调度大屏系统

## 📊 系统功能

### 左侧面板 - 物流任务
- 显示 2 个示例任务
- 支持创建新任务
- 点击任务查看详情

### 中央区域 - 3D 地图
- 苏州市区完整显示
- 3 个起降点（蓝色标记）
- 3 个禁飞区（红色 3D 棱柱）
- 规划的航线（绿色流光线）

### 右侧面板 - 数据报表
- 活跃任务数
- 已完成任务数
- 禁飞区数量
- 起降点数量

### 底部 - 无人机飞行模拟
规划路径后会显示飞行控制面板：
- **开始**：启动飞行
- **暂停**：暂停飞行
- **继续**：从暂停位置继续
- **重置**：重新开始
- **速度调节**：0.5x - 3.0x

## 🔧 常见问题解决

### 问题 1：MySQL 服务无法启动

**错误信息**：`The MySQL80 service is not started`

**解决方案**：

```bash
# 以管理员身份打开 PowerShell，执行：
Start-Service MySQL80

# 如果仍然失败，检查 MySQL 是否正确安装
Get-Service MySQL80 | Format-List

# 如果服务不存在，需要重新安装 MySQL
```

### 问题 2：数据库连接失败

**错误信息**：`Error: connect ECONNREFUSED 127.0.0.1:3306`

**解决方案**：

```bash
# 1. 确保 MySQL 服务已启动
Get-Service MySQL80

# 2. 测试数据库连接
mysql -u root -proot -e "SELECT 1"

# 3. 检查 .env.local 文件中的数据库连接字符串
# 应该是：mysql://root:root@localhost:3306/low_altitude_logistics

# 4. 如果使用了不同的 MySQL 端口，修改连接字符串
# 例如：mysql://root:root@localhost:3307/low_altitude_logistics
```

### 问题 3：端口 3000 已被占用

**错误信息**：`Error: listen EADDRINUSE :::3000`

**解决方案**：

```bash
# 方案一：使用其他端口
$env:PORT=3001
npm run dev

# 方案二：找到占用端口的进程并关闭
# 打开 PowerShell（管理员），执行：
Get-NetTCPConnection -LocalPort 3000 | Select-Object OwningProcess
taskkill /PID <PID> /F

# 然后重新启动开发服务器
npm run dev
```

### 问题 4：依赖安装失败

**错误信息**：`npm ERR! code ERESOLVE`

**解决方案**：

```bash
# 清除 npm 缓存
npm cache clean --force

# 使用 --legacy-peer-deps 标志重新安装
npm install --legacy-peer-deps

# 或使用 pnpm（推荐）
npm install -g pnpm
pnpm install
```

### 问题 5：地图不显示

**原因**：MapLibre GL JS 库加载失败

**解决方案**：

1. 打开浏览器开发者工具（F12）
2. 查看 Console 标签页的错误信息
3. 清除浏览器缓存：`Ctrl+Shift+Delete`
4. 刷新页面：`Ctrl+R`
5. 如果仍有问题，重启开发服务器：
   - 在 PowerShell 中按 `Ctrl+C` 停止
   - 执行 `npm run dev` 重启

### 问题 6：SQL 导入失败

**错误信息**：`Access denied for user 'root'@'localhost'`

**解决方案**：

```bash
# 检查密码是否正确
mysql -u root -proot -e "SELECT 1"

# 如果提示密码错误，重置 MySQL root 密码
# 1. 停止 MySQL 服务
net stop MySQL80

# 2. 使用 --skip-grant-tables 启动 MySQL
# 需要编辑 my.ini 文件，添加 skip-grant-tables，然后重启

# 或使用 MySQL 安装程序重置密码
```

## 📦 生产部署（可选）

### 构建生产版本

```bash
# 构建前端和后端
npm run build

# 构建结果在 dist 目录中
```

### 运行生产版本

```bash
# 启动生产服务器
npm start

# 服务器将在 http://localhost:3000 启动
```

## 🧪 运行测试

```bash
# 运行所有测试
npm test

# 查看测试结果
```

## 📁 项目结构

```
low_altitude_logistics/
├── client/                    # 前端代码
│   ├── src/
│   │   ├── components/       # React 组件
│   │   ├── pages/            # 页面组件
│   │   └── App.tsx           # 主应用
│   └── index.html
├── server/                    # 后端代码
│   ├── routers/              # API 路由
│   ├── db.ts                 # 数据库查询
│   ├── pathPlanning.ts       # 路径规划算法
│   └── _core/                # 核心框架
├── drizzle/                  # 数据库 Schema
│   └── 0000_shiny_carmella_unuscione.sql  # SQL 建表文件
├── scripts/                  # 工具脚本
│   └── seed-db.mjs          # 数据初始化脚本
├── .env.local               # 环境变量文件（需要创建）
├── package.json
└── LOCAL_DEPLOYMENT.md      # 本部署教程
```

## 🎨 自定义配置

### 修改地图中心坐标

编辑 `client/src/components/LogisticsMap3D.tsx`：

```typescript
// 找到这行，修改坐标（默认为苏州）
center: [120.62, 31.32], // [经度, 纬度]

// 例如，改为北京：
center: [116.41, 39.90], // 北京
```

### 修改主题颜色

编辑 `client/src/index.css`，修改 CSS 变量：

```css
:root {
  --primary: #00ff88;      /* 主色（霓虹绿） */
  --secondary: #00ccff;    /* 次色（青色） */
  --accent: #ff00ff;       /* 强调色（品红） */
  --background: #0a0e27;   /* 背景色 */
}
```

## 📞 故障排除清单

部署遇到问题时，按以下顺序检查：

- [ ] Node.js 已安装（`node -v` 显示版本号）
- [ ] MySQL 服务已启动（`Get-Service MySQL80` 显示 Running）
- [ ] 数据库已创建（`mysql -u root -proot -e "SHOW DATABASES;"`）
- [ ] `.env.local` 文件已创建并配置正确
- [ ] 依赖已安装（`node_modules` 文件夹存在）
- [ ] 端口 3000 未被占用
- [ ] 防火墙未阻止 3000 端口

## 📖 更多资源

- [Node.js 官网](https://nodejs.org/)
- [MySQL 官网](https://www.mysql.com/)
- [Vue 3 文档](https://vuejs.org/)
- [MapLibre GL JS 文档](https://maplibre.org/)

## ✅ 快速检查清单

部署完成后，验证以下功能：

- [ ] 浏览器能访问 `http://localhost:3000`
- [ ] 左侧显示 2 个示例任务
- [ ] 中央地图显示苏州市区
- [ ] 右侧数据报表显示统计数据
- [ ] 点击任务能在地图上显示起点和终点
- [ ] 点击"规划路径"能生成航线
- [ ] 点击"开始"能启动无人机飞行模拟

---

**祝您部署顺利！** 🚀

如有问题，请检查浏览器控制台（F12）和 PowerShell 的错误信息。
