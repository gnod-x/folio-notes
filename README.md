# 页间 · Folio Notes

运行在 Instabox two 的独立团队笔记工作台，使用 React、Tiptap、Express 和 SQLite。支持中文界面、知识库、富文本笔记、账号与团队角色。

## 功能

- 访客独立演示空间，可注册升级并保留已有内容。
- 知识库、笔记搜索、置顶、回收站与 HTML / JSON 导出。
- 自动保存、版本冲突保护，以及最近 20 个内容版本。
- owner / editor / viewer 权限与团队邀请。
- 桌面与手机布局、键盘操作和减少动态效果设置。

## 本地运行

需要 Node.js 22（two 使用 22.23.3）和 npm。

```bash
npm ci
npm run build
npm start
```

打开 http://localhost:4310。服务默认监听 `0.0.0.0:4310`；可通过 `PORT` 指定端口，通过 `DATA_DIR` 指定数据目录，默认是项目下的 `var/`。

开发前端使用 `npm run dev`，API 服务另用 `npm start` 启动；Vite 会代理 API 请求。

## 检查与测试

```bash
npm run check
npm test
INSTABOX_HEADLESS=1 npm run test:e2e
INSTABOX_HEADLESS=1 npm run test:accounts
```

浏览器测试使用 `/usr/bin/chromium`；在其他 Linux 环境需先安装 Chromium。测试自动创建所需目录，在 `/tmp/ai-work/` 使用独立临时数据库，结束后删除，不操作生产数据库。浏览器验收结果写入被 Git 忽略的 `evidence/`。

## 目录与数据

- `src/`：React 工作台和样式。
- `server/`：Express API、SQLite 存储与演示数据。
- `public/`：字体、图标和封面。
- `tests/`：API、浏览器和账号邀请测试。
- `deploy/`：two 上使用的 systemd 单元；其他主机部署前需调整用户与路径。
- `docs/`：设计、运行维护、资源来源与历史验收说明。

仓库包含源码、资源、测试和文档；`var/` 中的账号与笔记数据库、`node_modules/`、`dist/`、本地配置及临时验收产物不进入版本库。数据库需要另行私有备份，GitHub 源码仓库不能用于恢复已有笔记。

## 文档

- [项目契约](CLAUDE.md)
- [运行与维护](docs/OPERATIONS.md)
- [历史验收](docs/ACCEPTANCE.md)
- [设计约定](docs/DESIGN.md)
- [资源来源](docs/ASSETS.md)

当前版本不支持实时协作、离线同步、SSO、MFA、邮件找回密码或自动异机备份；具体边界见运行维护文档。
