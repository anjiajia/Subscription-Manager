#!/bin/bash
# 极简部署脚本 - 使用 wrangler login

echo "==================================="
echo "  SubsTracker 极简部署"
echo "==================================="
echo ""

# 步骤 1: 检查是否已登录
echo "步骤 1/4: 检查登录状态..."
echo ""

if npx wrangler whoami &>/dev/null; then
    echo "✓ 已登录 Cloudflare"
    echo ""
    npx wrangler whoami
    echo ""
else
    echo "未登录，正在打开浏览器登录..."
    echo ""
    npx wrangler login

    if [ $? -ne 0 ]; then
        echo "❌ 登录失败"
        exit 1
    fi

    echo ""
    npx wrangler whoami
    echo ""
fi

# 步骤 2: 获取账户 ID
echo "步骤 2/4: 获取账户 ID..."
echo ""

account_info=$(npx wrangler whoami)
account_id=$(echo "$account_info" | grep -o 'Account ID: .*' | sed 's/Account ID: //' | xargs)

if [ -z "$account_id" ]; then
    echo "⚠️  无法自动获取账户 ID"
    echo "请在 Cloudflare Dashboard 查看: https://dash.cloudflare.com/"
    echo ""
    read -p "请输入账户 ID: " account_id
fi

if [ -z "$account_id" ]; then
    echo "❌ 账户 ID 不能为空"
    exit 1
fi

echo "✓ 账户 ID: $account_id"
echo ""

# 步骤 3: 更新 wrangler.toml
echo "步骤 3/4: 配置 wrangler.toml..."
echo ""

cd /Users/xiyue/Downloads/SubsTracker-master

# 更新 account_id
if grep -q "^account_id = " wrangler.toml; then
    sed -i '' "s/^account_id = .*/account_id = \"$account_id\"/" wrangler.toml
else
    sed -i '' "4 a\\
account_id = \"$account_id\"
" wrangler.toml
fi

echo "✓ wrangler.toml 已更新"
echo ""

# 步骤 4: 配置 KV 并部署
echo "步骤 4/4: 配置 KV 并部署..."
echo ""

echo "--- 配置 KV 命名空间 ---"
# 使用 wrangler 命令创建 KV
npx wrangler kv namespace create "SUBSCRIPTIONS_KV" 2>/dev/null || echo "SUBSCRIPTIONS_KV 可能已存在"
npx wrangler kv namespace create "SUBSCRIPTIONS_KV_PREVIEW" 2>/dev/null || echo "SUBSCRIPTIONS_KV_PREVIEW 可能已存在"

echo "✓ KV 命名空间配置完成"
echo ""

echo "--- 部署 Worker ---"
npx wrangler deploy

if [ $? -eq 0 ]; then
    echo ""
    echo "==================================="
    echo "✅✅✅ 部署成功！✅✅✅"
    echo "==================================="
    echo ""
    echo "📌 下一步:"
    echo "   1. 查看部署 URL"
    echo "   2. 首次登录（会显示随机密码）"
    echo "   3. 立即修改密码"
    echo ""
    echo "🔗 查看部署信息:"
    echo "   npx wrangler deployments list"
    echo ""
    echo "📊 实时日志:"
    echo "   npx wrangler tail"
    echo ""
else
    echo ""
    echo "❌ 部署失败"
    echo ""
    echo "建议:"
    echo "1. 检查 wrangler.toml 配置"
    echo "2. 确认账户 ID 正确"
    echo "3. 查看详细错误: npx wrangler deploy --verbose"
    echo ""
    exit 1
fi
