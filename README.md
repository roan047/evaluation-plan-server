# 招采履约评价表 - Bitable API Server

为 evaluation-plan-c 项目提供后端 API，运行在 Railway。

## 端点

| Method | Path | 说明 |
|--------|------|------|
| GET | `/health` | 健康检查 |
| POST | `/api/bitable/test` | 测试飞书连接 |
| GET | `/api/bitable/records` | 列出所有评价记录 |
| POST | `/api/bitable/records` | 创建评价记录 |
| DELETE | `/api/bitable/records/:recordId` | 删除评价记录 |

所有 API 调用需要在请求头带上：
- `X-Lark-App-Id`: 飞书自建应用 App ID
- `X-Lark-App-Secret`: 飞书自建应用 App Secret

## 环境变量

Railway 部署时需设置：
- `PORT` (Railway 自动提供)
- 可选：`LARK_APP_ID`、`LARK_APP_SECRET`（作为默认凭证，请求头不传时用）

## 部署

Railway 用 Nixpacks 自动检测 Node.js 项目：
1. `npm install`
2. `npm start` → `node server/index.js`
