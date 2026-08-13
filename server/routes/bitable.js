const express = require('express');
const router = express.Router();

const FEISHU_API_BASE = 'https://open.feishu.cn/open-apis';
const BASE_TOKEN = 'XFmVbaLbvaWyE7sGq6uclknDnBh';

let tokenCache = null;

function getCredentials(req) {
  const appId = req.headers['x-lark-app-id'] || process.env.LARK_APP_ID || process.env.FEISHU_APP_ID || '';
  const appSecret = req.headers['x-lark-app-secret'] || process.env.LARK_APP_SECRET || process.env.FEISHU_APP_SECRET || '';
  return { appId, appSecret };
}

async function getTenantAccessToken(appId, appSecret) {
  if (tokenCache && tokenCache.appId === appId && Date.now() < tokenCache.expiresAt) {
    return tokenCache.token;
  }
  if (!appId || !appSecret) {
    throw new Error('飞书应用凭证未配置。请在管理后台「飞书配置」中填写 App ID 和 App Secret');
  }
  const res = await fetch(`${FEISHU_API_BASE}/auth/v3/tenant_access_token/internal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ app_id: appId, app_secret: appSecret })
  });
  const data = await res.json();
  if (data.code !== 0) {
    throw new Error(`获取 tenant_access_token 失败: ${data.msg}`);
  }
  tokenCache = {
    appId,
    token: data.tenant_access_token,
    expiresAt: Date.now() + (data.expire - 300) * 1000
  };
  return tokenCache.token;
}

let cachedTableId = null;

async function getTableId(token) {
  if (cachedTableId) return cachedTableId;
  const res = await fetch(`${FEISHU_API_BASE}/bitable/v1/apps/${BASE_TOKEN}/tables`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json();
  if (data.code !== 0) {
    throw new Error(`获取多维表格列表失败: ${data.msg}`);
  }
  const tables = data?.data?.items;
  if (!tables || tables.length === 0) {
    throw new Error('多维表格中没有找到数据表');
  }
  cachedTableId = tables[0].table_id;
  return cachedTableId;
}

function fieldsToRecord(fields, recordId) {
  return {
    id: recordId,
    evaluationDate: String(fields['评价日期'] || ''),
    supplierName: String(fields['供应商名称'] || ''),
    evaluator: String(fields['评价人'] || []),
    reviewer: String(fields['审核人'] || []),
    evaluationPeriod: String(fields['评估周期'] || ''),
    majorCategory: String(fields['大类'] || ''),
    subCategory: String(fields['细类'] || ''),
    obtainedScore: Number(fields['已得分'] || 0),
    totalScore: Number(fields['总分'] || 0),
    grade: String(fields['评价等级'] || ''),
    overallEvaluation: String(fields['整体评价'] || ''),
    savedAt: String(fields['保存时间'] || new Date().toISOString())
  };
}

function recordToFields(record) {
  return {
    评价日期: String(record.evaluationDate || ''),
    供应商名称: String(record.supplierName || ''),
    评估周期: String(record.evaluationPeriod || ''),
    大类: String(record.majorCategory || ''),
    细类: String(record.subCategory || ''),
    已得分: Number(record.obtainedScore || 0),
    总分: Number(record.totalScore || 0),
    评价等级: String(record.grade || ''),
    整体评价: String(record.overallEvaluation || ''),
    保存时间: String(record.savedAt || new Date().toISOString())
  };
}

// POST /api/bitable/test - 测试连接
router.post('/test', async (req, res) => {
  try {
    const { appId, appSecret } = getCredentials(req);
    const token = await getTenantAccessToken(appId, appSecret);
    const tableId = await getTableId(token);
    res.json({ success: true, message: '连接成功', tableId });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// GET /api/bitable/records - 列出所有记录
router.get('/records', async (req, res) => {
  try {
    const { appId, appSecret } = getCredentials(req);
    const token = await getTenantAccessToken(appId, appSecret);
    const tableId = await getTableId(token);

    const allRecords = [];
    let pageToken = '';
    let hasMore = true;

    while (hasMore) {
      const qs = new URLSearchParams({ page_size: '500' });
      if (pageToken) qs.set('page_token', pageToken);

      const res = await fetch(`${FEISHU_API_BASE}/bitable/v1/apps/${BASE_TOKEN}/tables/${tableId}/records?${qs}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.code !== 0) {
        throw new Error(`查询记录失败: ${data.msg}`);
      }
      const items = data?.data?.items || [];
      for (const item of items) {
        allRecords.push(fieldsToRecord(item.fields, item.record_id));
      }
      hasMore = data?.data?.has_more === true;
      pageToken = data?.data?.page_token || '';
    }

    res.json({ success: true, data: allRecords });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/bitable/records - 创建记录
router.post('/records', async (req, res) => {
  try {
    const { appId, appSecret } = getCredentials(req);
    const token = await getTenantAccessToken(appId, appSecret);
    const tableId = await getTableId(token);
    const fields = recordToFields(req.body);

    const r = await fetch(`${FEISHU_API_BASE}/bitable/v1/apps/${BASE_TOKEN}/tables/${tableId}/records`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields })
    });
    const data = await r.json();
    if (data.code !== 0) {
      throw new Error(`创建记录失败: ${data.msg}`);
    }
    const record = fieldsToRecord(data.data.record.fields, data.data.record.record_id);
    res.json({ success: true, data: record });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/bitable/records/:recordId - 删除记录
router.delete('/records/:recordId', async (req, res) => {
  try {
    const { appId, appSecret } = getCredentials(req);
    const token = await getTenantAccessToken(appId, appSecret);
    const tableId = await getTableId(token);
    const { recordId } = req.params;

    const r = await fetch(`${FEISHU_API_BASE}/bitable/v1/apps/${BASE_TOKEN}/tables/${tableId}/records/${recordId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await r.json();
    if (data.code !== 0) {
      throw new Error(`删除记录失败: ${data.msg}`);
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
