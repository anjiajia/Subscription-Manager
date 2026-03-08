# 部署说明

## 快速部署

### 前提条件

1. Cloudflare 账户
2. Cloudflare API Token（需要以下权限）：
   - Account - Workers Scripts (Edit)
   - Account - Workers KV Storage (Edit)
   - Account - Account Settings (Read)

### 三个命令完成部署

```bash
# 1. 设置 API Token
export CLOUDFLARE_API_TOKEN="你的完整Token"

# 2. 初始化配置并部署
./ez-deploy.sh
```

就这么简单！

---

## 首次使用

### 1. 查看初始密码

部署成功后，访问：
```
https://subscription-manager.你的账户.workers.dev/api/init-password
```

会返回初始密码，格式：
```json
{
  "success": true,
  "username": "admin",
  "password": "随机密码",
  "message": "请立即登录并修改密码"
}
```

### 2. 登录系统

访问 Worker URL，使用：
- 用户名：admin
- 密码：上述返回的密码

### 3. 修改密码

登录后，进入「配置」页面立即修改密码。

---

## 常用命令

### 配置 KV 并部署
```bash
export CLOUDFLARE_API_TOKEN="你的Token"
./ez-deploy.sh
```

### 仅部署（不重新配置 KV）
```bash
npx wrangler deploy
```

### 查看部署历史
```bash
npx wrangler deployments list
```

### 实时日志
```bash
npx wrangler tail
```

---

## 忘记密码？

方法 1：访问 `/api/init-password` 端点（仅首次可用）

方法 2：通过 Cloudflare Dashboard 查看 KV 数据

方法 3：删除 KV 中的 `config` 键，重新部署
```bash
# 查看 KV ID
npx wrangler kv namespace list

# 删除 config
npx wrangler kv:key delete "config" --namespace-id=你的KV_ID
```

---

## API Token 创建

1. 访问：https://dash.cloudflare.com/profile/api-tokens
2. 点击"创建令牌"
3. 选择"自定义令牌"
4. 添加权限：
   - Account - Workers Scripts (Edit)
   - Account - Workers KV Storage (Edit)
   - Account - Account Settings (Read)
5. 生成并复制 Token

---

## 问题排查

### wrangler 命令未找到
```bash
npm install -g wrangler
```

### 权限错误
检查 API Token 是否有足够权限

### KV 配置失败
检查账户是否超出 KV 配额（免费账户有限制）

---

## 支持的通知渠道

- Telegram
- 企业微信
- 钉钉（支持文本、Markdown、ActionCard）
- Webhook
- Email
- Bark
- Gotify

---

部署完成后，立即登录并修改密码！🔐
