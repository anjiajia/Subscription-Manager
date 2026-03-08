# Subscription Manager

Subscription Manager 是一个基于 Cloudflare Workers 构建的完全无服务器、轻量级的订阅管理与提醒系统。该系统利用 Cloudflare Workers 及其自带的 KV 存储实现订阅的管理与数据持久化，通过定时任务自动检查即将到期的订阅并发送提醒。

## 主要特性

- 🚀 **Serverless 架构**：完全运行在 Cloudflare Workers 上，轻量、快速，可免费托管。
- 📦 **免数据库**：利用 Cloudflare KV 存储用户数据和配置，无需外部数据库依赖。
- ⏰ **定时检测与提醒**：内置 Cron 触发器（每小时检查一次），自动识别即将到期的订阅。
- 🔔 **多渠道通知支持**：支持超过 7 种通知推送方式，包括：
  - Telegram
  - 微信（企业微信）
  - 钉钉（支持文本、Markdown、ActionCard 格式）
  - Webhook
  - Email
  - Bark
  - Gotify
- 📅 **多时间计算支持**：支持农历（Lunar Calendar）与公历的时间计算，满足多样化的续费周期检查。
- 🔐 **内置后台管理系统**：自带 Web UI 提供可视化界面，支持多视图管理订阅内容。

---

## 快速指南（部署与初始化）

由于该项目强依赖于 Cloudflare 环境及其 KV 存储，部署前需要预设好 Cloudflare API Token。

关于完整的**「如何配置环境、部署代码、初始化并获取 admin 密码」**的说明，请查阅独立的文档：

👉 [查看部署说明 (DEPLOY.md)](./DEPLOY.md)

---

## 项目目录结构

```text
.
├── DEPLOY.md               # 详细的部署流程与密码重置指南
├── ez-deploy.sh            # 一键自动化部署脚本
├── package.json            # 项目依赖信息与配置
├── wrangler.toml           # Cloudflare Worker 核心配置文件（含KV绑定与触发器）
├── scripts/
│   └── setup-kv-alt.js     # 辅助构建 KV Namespace 的脚本
└── src/                    # 核心代码目录
    ├── index.js            # 服务入口文件（处理 HTTP 请求和 cron 触发器）
    ├── api/                # 后端 API 路由及相关 Controller（如后台管理、用户鉴权等）
    ├── core/               # 核心工具层（如时区处理、日期换算等）
    ├── data/               # 数据库访问与 KV 读写封装层
    ├── services/           # 核心业务逻辑（如调度器 scheduler，处理定期检查）
    └── views/              # 后台管理界面的前端展示（页面渲染与交互逻辑）
```

---

## 开发与调试

如果想要在本地测试或进行二次开发，请确保已经安装好 Node.js 和 Wrangler CLI：

```bash
# 全局安装 Wrangler CLI
npm install -g wrangler

# 登录 Cloudflare（如尚未登录）
npx wrangler login
```

本地并没有包含繁琐的打包流程控制，主要通过基于 `nodejs_compat` 兼容性标识的纯 JS 实现（部分借助 Hono 等框架逻辑）。更多针对 `Cloudflare KV` 的开发测试指南，请参考官方 [Wrangler 文档](https://developers.cloudflare.com/workers/wrangler/commands/)。

## 许可证

此项目采用 [MIT](./package.json) License 加以授权。
