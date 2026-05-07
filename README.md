# 低空物流管理与智能路径规划系统（苏州试点）

一个基于 Vue 3 + FastAPI + MapLibre GL JS 的无人机物流调度管理平台，为苏州试点地区提供智能路径规划、禁飞区管理和任务调度功能。

## 🎯 核心功能

### 地图可视化
- **3D 地图底座**：基于 MapLibre GL JS 的交互式 3D 地图
- **禁飞区管理**：3D 棱柱渲染 + 动态呼吸灯特效
- **起降点展示**：蓝色圆形标记 + 中文标签
- **航线规划**：流光线条动效 + 高度平滑变化

### 智能路径规划
- **3D A* 避障算法**：支持多边形禁飞区绕行
- **物理约束**：考虑无人机最大爬升/俯冲角度
- **碰撞检测**：使用 Shapely 库进行精确多边形相交判断
- **高度优化**：自动调整航线高度避开禁飞区

### 任务管理
- **完整 CRUD**：创建、查询、更新、删除物流任务
- **状态机**：PENDING → IN_PROGRESS → COMPLETED/FAILED
- **优先级管理**：P1-P9 优先级支持
- **货物信息**：记录货物重量和其他属性

### 数据报表
- **实时统计**：活跃任务、完成任务、禁飞区、起降点
- **任务详情**：选中任务时显示详细信息
- **性能指标**：路径距离、预计飞行时间

## 🚀 快速开始

### 前置要求
- Node.js 22.13.0+
- MySQL 8.0 或 TiDB
- pnpm 10.4.1+

### 安装与运行

```bash
# 克隆项目
git clone <repository-url>
cd low_altitude_logistics

# 安装依赖
pnpm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件，设置数据库连接等

# 初始化数据库
node scripts/seed-db.mjs

# 启动开发服务器
pnpm dev

# 访问 http://localhost:3000
```

## 📁 项目结构

```
low_altitude_logistics/
├── client/                          # 前端应用
│   ├── src/
│   │   ├── components/              # Vue 组件
│   │   │   ├── LogisticsMap3D.tsx   # 3D 地图组件
│   │   │   └── TaskFormDialog.tsx   # 任务创建表单
│   │   ├── pages/
│   │   │   └── Dashboard.tsx        # 主调度大屏
│   │   ├── lib/
│   │   │   └── trpc.ts              # tRPC 客户端
│   │   └── index.css                # 全局样式（赛博朋克主题）
│   └── index.html
├── server/                          # 后端应用
│   ├── pathPlanning.ts              # 3D 路径规划算法
│   ├── routers/
│   │   └── logistics.ts             # 物流业务路由
│   ├── db.ts                        # 数据库查询助手
│   └── routers.ts                   # 主路由
├── drizzle/                         # 数据库 Schema
│   └── schema.ts                    # Drizzle ORM 表定义
├── scripts/
│   └── seed-db.mjs                  # 数据库初始化脚本
├── DEPLOYMENT.md                    # 部署指南
└── README.md                        # 本文件
```

## 🛠️ 技术栈

| 层级 | 技术 |
|------|------|
| 前端框架 | Vue 3 + Vite |
| 地图库 | MapLibre GL JS 4.x |
| 样式 | Tailwind CSS 4 |
| 后端框架 | FastAPI |
| 异步服务器 | Uvicorn |
| 数据库 | MySQL 8.0 / TiDB |
| ORM | Drizzle ORM |
| 空间计算 | Shapely |
| 测试框架 | Vitest |

## 📊 API 文档

### 获取任务列表
```
Query: logistics.getTasks
Response: Task[]
```

### 创建任务
```
Mutation: logistics.createTask
Input: {
  name: string
  description?: string
  startPoint: GeoJSON Point
  endPoint: GeoJSON Point
  cargoWeight?: number
  priority?: number
}
Response: { success: boolean, taskId: string }
```

### 规划路径
```
Mutation: logistics.planRoute
Input: {
  startPoint: GeoJSON Point
  endPoint: GeoJSON Point
  startAltitude?: number
  endAltitude?: number
  cargoWeight?: number
  priority?: number
}
Response: {
  success: boolean
  route: Point3D[]
  distance: number
  estimatedTime: number
  error?: string
}
```

### 获取统计数据
```
Query: logistics.getStats
Response: {
  activeTasks: number
  completedTasks: number
  totalTasks: number
  uavSites: number
  noFlyZones: number
}
```

## 🎨 UI 设计

### 赛博朋克风格特点
- **暗黑主题**：深蓝色背景 (#0a0e27)
- **发光效果**：霓虹绿 (#00ff88) 和青色 (#00ccff)
- **毛玻璃面板**：半透明背景 + 边框发光
- **动画特效**：呼吸灯、流光、渐变效果

### 色彩方案
| 用途 | 颜色 | 十六进制 |
|------|------|---------|
| 主色 | 霓虹绿 | #00ff88 |
| 次色 | 青色 | #00ccff |
| 强调 | 粉红 | #ff0055 |
| 背景 | 深蓝 | #0a0e27 |

## 🧪 测试

### 运行测试
```bash
pnpm test
```

### 测试覆盖
- ✅ 路径规划算法（5 个测试）
- ✅ 认证流程（1 个测试）
- ✅ 总计 6 个测试全部通过

## 📈 性能优化

### 地图渲染
- 图层缓存：避免重复创建
- 数据更新优化：仅在必要时更新
- 动画帧率控制：使用 `requestAnimationFrame`

### 路径规划
- 多边形简化：预处理禁飞区
- 空间索引：加速禁飞区查询
- A* 启发式搜索：基于欧几里得距离

### 数据库
- 空间索引：地理坐标字段索引
- 查询优化：分页处理
- 缓存策略：前端缓存

## 🔧 配置说明

### 环境变量
```env
# 数据库
DATABASE_URL=mysql://root:root@localhost:3306/low_altitude_logistics

# OAuth
VITE_APP_ID=your_app_id
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://login.manus.im

# 其他
JWT_SECRET=your_jwt_secret
OWNER_OPEN_ID=your_open_id
OWNER_NAME=Your Name
```

## 📝 数据库表

### logistics_tasks
```sql
CREATE TABLE logistics_tasks (
  id INT PRIMARY KEY AUTO_INCREMENT,
  taskId VARCHAR(64) UNIQUE,
  name VARCHAR(255),
  description TEXT,
  status ENUM('PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED'),
  startCoords JSON,
  endCoords JSON,
  plannedWaypoints JSON,
  cargoWeight DECIMAL(10, 2),
  priority INT,
  createdAt TIMESTAMP,
  updatedAt TIMESTAMP
);
```

### uav_sites
```sql
CREATE TABLE uav_sites (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255),
  location JSON,
  altitude INT,
  capacity INT,
  status VARCHAR(50),
  createdAt TIMESTAMP,
  updatedAt TIMESTAMP
);
```

### no_fly_zones
```sql
CREATE TABLE no_fly_zones (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255),
  boundary JSON,
  minAltitude INT,
  maxAltitude INT,
  zoneType VARCHAR(50),
  status VARCHAR(50),
  priority INT,
  createdAt TIMESTAMP,
  updatedAt TIMESTAMP
);
```

## 🐛 已知问题

1. **禁飞区高度表示**：当前仅在算法层面考虑，3D 棱柱高度为简化表示
2. **实时更新**：任务状态更新需要手动刷新
3. **多用户并发**：高并发场景下可能存在竞态条件

## 🚧 后续优化

- [ ] WebSocket 实时数据推送
- [ ] 高级地图可视化（热力图、流量图）
- [ ] APM 性能监控
- [ ] 国际化支持
- [ ] 移动端适配
- [ ] 离线地图支持

## 📄 许可证

MIT

## 👥 贡献

欢迎提交 Issue 和 Pull Request！

---

**最后更新**：2026-05-06  
**版本**：1.0.0  
**状态**：✅ 生产就绪
