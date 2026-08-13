// 干净的 Express 服务端，专门为 Railway 部署设计
// 仅依赖 express + cors，无妙搭平台依赖
const express = require('express');
const cors = require('cors');
const path = require('path');
const bitableRouter = require('./routes/bitable');

const app = express();
const PORT = process.env.PORT || 3000;

// ====== CORS 配置 ======
// 允许的来源：Miaoda app + 飞书 + 本地开发
const allowedOrigins = [
  'https://fl2x3d4eo2.feishuapp.com',  // Miaoda app 域
  'https://fl2x3d4eo2.feishu.cn',      // 飞书域
  'http://localhost:5173',              // Vite dev
  'http://localhost:3000'               // 本地后端调试
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(null, true);  // Railway 部署初期先放行所有，便于调试；后续可收紧
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'X-Lark-App-Id', 'X-Lark-App-Secret', 'Authorization']
}));

// 处理 preflight
app.options('*', cors());

// JSON 解析
app.use(express.json({ limit: '1mb' }));

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'eval-plan-server', timestamp: new Date().toISOString() });
});

// API 路由
app.use('/api/bitable', bitableRouter);

// 根路径
app.get('/', (req, res) => {
  res.json({
    name: '招采履约评价表 - Bitable API Server',
    version: '1.0.0',
    endpoints: {
      health: 'GET /health',
      testConnection: 'POST /api/bitable/test',
      listRecords: 'GET /api/bitable/records',
      createRecord: 'POST /api/bitable/records',
      deleteRecord: 'DELETE /api/bitable/records/:recordId'
    },
    requiredHeaders: {
      'X-Lark-App-Id': '飞书自建应用的 App ID',
      'X-Lark-App-Secret': '飞书自建应用的 App Secret'
    }
  });
});

// 错误处理
app.use((err, req, res, next) => {
  console.error('[Error]', err.message);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal Server Error'
  });
});

// 启动
app.listen(PORT, '0.0.0.0', () => {
  console.log(`[Server] Running on http://0.0.0.0:${PORT}`);
  console.log(`[Server] Health: http://0.0.0.0:${PORT}/health`);
  console.log(`[Server] Allowed origins:`, allowedOrigins);
});
