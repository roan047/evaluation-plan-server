# 招采履约评价表 - Bitable API Server

为 evaluation-plan-c 项目提供后端 API，部署在 Render（永久免费）。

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

Render 部署时需设置（不设置也能跑，凭证走请求头）：
- `LARK_APP_ID` - 飞书自建应用 App ID
- `LARK_APP_SECRET` - 飞书自建应用 App Secret

## 部署到 Render

1. https://render.com 用 GitHub 登录
2. New + → Blueprint
3. 选 `roan047/evaluation-plan-server` 仓库
4. Render 自动读 `render.yaml` 配置
5. 在 Environment 添加 `LARK_APP_ID` 和 `LARK_APP_SECRET`
6. 部署完成拿到 `.onrender.com` 域名
