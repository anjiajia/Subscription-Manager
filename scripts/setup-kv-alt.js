#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = process.cwd();
const WRANGLER_TOML = path.join(ROOT, 'wrangler.toml');
const PROD_TITLE = 'SUBSCRIPTIONS_KV';
const PREVIEW_TITLE_CANDIDATES = ['SUBSCRIPTIONS_KV_PREVIEW', 'SUBSCRIPTIONS_KV_preview'];

const token = process.env.CLOUDFLARE_API_TOKEN;

if (!token) {
  console.error('[setup-kv] ❌ 未设置 CLOUDFLARE_API_TOKEN 环境变量');
  console.error('[setup-kv] 请先运行: export CLOUDFLARE_API_TOKEN="你的Token"');
  process.exit(1);
}

// 获取账户 ID
function getAccountId() {
  try {
    const output = execSync(`curl -s -X GET "https://api.cloudflare.com/client/v4/accounts" -H "Authorization: Bearer ${token}" -H "Content-Type: application/json"`, {
      encoding: 'utf8'
    });

    const data = JSON.parse(output);
    if (!data.success || !data.result || data.result.length === 0) {
      throw new Error('无法获取账户信息');
    }

    return data.result[0].id;
  } catch (error) {
    throw new Error(`获取账户 ID 失败: ${error.message}`);
  }
}

// 列出所有 KV 命名空间
function listNamespaces(accountId) {
  try {
    const output = execSync(`curl -s -X GET "https://api.cloudflare.com/client/v4/accounts/${accountId}/storage/kv/namespaces" -H "Authorization: Bearer ${token}" -H "Content-Type: application/json"`, {
      encoding: 'utf8'
    });

    const data = JSON.parse(output);
    if (!data.success) {
      throw new Error('获取 KV 列表失败: ' + (data.errors?.[0]?.message || '未知错误'));
    }

    return Array.isArray(data.result) ? data.result : [];
  } catch (error) {
    throw new Error(`列出 KV 命名空间失败: ${error.message}`);
  }
}

// 创建 KV 命名空间
function createNamespace(accountId, title) {
  console.log(`[setup-kv] 创建 KV 命名空间: ${title}`);

  try {
    const output = execSync(`curl -s -X POST "https://api.cloudflare.com/client/v4/accounts/${accountId}/storage/kv/namespaces" -H "Authorization: Bearer ${token}" -H "Content-Type: application/json" -d '{"title": "${title}"}'`, {
      encoding: 'utf8'
    });

    const data = JSON.parse(output);
    if (!data.success || !data.result) {
      throw new Error(data.errors?.[0]?.message || '创建失败');
    }

    console.log(`[setup-kv] ✓ 创建成功: ${title} (${data.result.id})`);
    return data.result;
  } catch (error) {
    throw new Error(`创建 KV 命名空间失败: ${error.message}`);
  }
}

// 确保命名空间存在
function ensureNamespace(accountId, title) {
  console.log(`[setup-kv] 检查命名空间: ${title}`);

  const namespaces = listNamespaces(accountId);
  const found = namespaces.find(ns => ns.title === title);

  if (found && found.id) {
    console.log(`[setup-kv] ✓ 命名空间已存在: ${title} (${found.id})`);
    return found;
  }

  // 不存在则创建
  return createNamespace(accountId, title);
}

// 更新 wrangler.toml
function updateWranglerToml(prodId, previewId, accountId) {
  if (!fs.existsSync(WRANGLER_TOML)) {
    throw new Error('未找到 wrangler.toml');
  }

  let content = fs.readFileSync(WRANGLER_TOML, 'utf8');

  // 添加或更新 account_id
  if (!content.includes('account_id = ')) {
    content = content.replace('(compatibility_flags = ["nodejs_compat"]?)', `$1\naccount_id = "${accountId}"`);
  }

  // 移除旧的 KV 配置
  content = content.replace(/\n# KV 命名空间配置[\s\S]*?(?=\n# 环境变量|\n\[vars\]|\n# 定时任务配置|\n\[triggers\]|$)/m, '\n');
  content = content.replace(/\n\[\[kv_namespaces\]\][\s\S]*?(?=\n\[|\n#|$)/g, '\n');

  // 添加新的 KV 配置
  const kvBlock = `\n# KV 命名空间配置（自动生成）\n[[kv_namespaces]]\nbinding = "SUBSCRIPTIONS_KV"\nid = "${prodId}"\npreview_id = "${previewId}"\n`;

  if (content.includes('\n[triggers]')) {
    content = content.replace('\n[triggers]', `${kvBlock}\n[triggers]`);
  } else if (content.includes('\n[vars]')) {
    content = content.replace('\n[vars]', `${kvBlock}\n[vars]`);
  } else {
    content = `${content.trimEnd()}\n${kvBlock}\n`;
  }

  fs.writeFileSync(WRANGLER_TOML, content, 'utf8');
  console.log('[setup-kv] ✓ wrangler.toml 已更新');
}

// 主函数
function main() {
  try {
    console.log('[setup-kv] =========================================');
    console.log('[setup-kv]   KV 命名空间配置工具');
    console.log('[setup-kv] =========================================');
    console.log('');

    // 获取账户 ID
    console.log('[setup-kv] 步骤 1/3: 获取账户信息...');
    const accountId = getAccountId();
    console.log(`[setup-kv] ✓ 账户 ID: ${accountId}`);
    console.log('');

    // 确保生产环境命名空间
    console.log('[setup-kv] 步骤 2/3: 配置 KV 命名空间...');
    const prod = ensureNamespace(accountId, PROD_TITLE);

    // 确保预览环境命名空间
    const namespaces = listNamespaces(accountId);
    let preview = null;
    for (const name of PREVIEW_TITLE_CANDIDATES) {
      preview = namespaces.find(ns => ns.title === name);
      if (preview && preview.id) break;
    }
    if (!preview || !preview.id) {
      preview = createNamespace(accountId, 'SUBSCRIPTIONS_KV_PREVIEW');
    }

    console.log('');

    // 更新配置文件
    console.log('[setup-kv] 步骤 3/3: 更新配置文件...');
    updateWranglerToml(prod.id, preview.id, accountId);

    console.log('');
    console.log('[setup-kv] =========================================');
    console.log('[setup-kv] ✅ 配置完成！');
    console.log('[setup-kv] =========================================');
    console.log('');
    console.log('[setup-kv] 生产环境 KV: ' + prod.id);
    console.log('[setup-kv] 预览环境 KV: ' + preview.id);
    console.log('[setup-kv] 账户 ID: ' + accountId);
    console.log('');
    console.log('[setup-kv] 现在可以运行: npx wrangler deploy');
    console.log('');
  } catch (error) {
    console.error('');
    console.error('[setup-kv] ❌ 失败:', error.message);
    console.error('');
    process.exit(1);
  }
}

main();
