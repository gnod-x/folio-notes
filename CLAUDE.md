# 页间项目契约

这是运行在 Instabox two 的独立团队笔记网站。源码由 Git 管理，业务数据仅保留在本机，不依赖 nexus-panel。源码仓库不包含数据库、依赖、构建结果或本机验收产物。机器自带的 AGENTS.md、MACHINE.md、README.md 不属于本项目，不得修改。

## 架构与边界

- 前端：React 19、Vite 6、Lucide、Tiptap 3；中文工作台，响应式侧栏，列表/卡片视图。
- 后端：Express 5，Node 22 内置 SQLite。数据库在 `var/notes.sqlite`，WAL 模式，进程同步事务。
- 端口：4310，独立 systemd 单元 `yejian-notes.service`。公网由 Instabox HTTPS 代理提供。
- 所有 SQL 使用绑定参数；每次笔记、知识库操作必须校验 session 的 workspace_id。权限角色是 owner / editor / viewer。
- 访客通过 30 天 HttpOnly / SameSite=Lax 会话进入独立空间，空间预置 8 篇演示笔记、3 个知识库；注册升级同一用户，保留原内容。HTTPS 下 Cookie 带 Secure。
- 密码仅存 scrypt 加盐哈希，不存明文；会话和邀请令牌只存 SHA-256。不得在日志或测试报告中写密码、会话、邀请令牌。
- 笔记正文服务端白名单净化。更新必须携带 version，旧版本返回 409，不覆盖新内容；最多保留 20 个历史内容版本。
- 自动保存 650ms；编辑器切换页面或账号前先尝试保存；保存失败保持编辑器并允许导出内容。没有实时协作或离线编辑。
- 删除笔记先进入回收站；永久删除必须先已在回收站，并在界面确认。删除知识库时笔记成为未分类，不删除内容。
- 团队邀请仅管理员创建，7 天有效、20 个新成员上限，分配 editor / viewer；注册账号后才能接受邀请。

## 开发和部署

`npm install` / `npm run build` / `npm start`。日常部署用 `npm ci` 后构建，再 `sudo systemctl restart yejian-notes.service`。Vite 开发服务器代理 API 到 4310。

执行 API 生命周期测试 `npm test`、浏览器验收 `INSTABOX_HEADLESS=1 npm run test:e2e` 和账号邀请验收 `INSTABOX_HEADLESS=1 npm run test:accounts`。两者使用隔离临时数据库，结束删除；不得用生产数据库跑破坏性测试。

验证变更时检查服务状态、`/api/health`、公共 HTTPS 页面以及手机宽度。重大行为变更同步改写本契约、`docs/OPERATIONS.md` 与 `docs/ACCEPTANCE.md`。

## 产物与数据

保留 `src/`、`server/`、`tests/`、`deploy/`、`public/`、`docs/`、lockfile、当前 `node_modules/`、`dist/` 与 `var/`。`evidence/` 仅保留一份成功验收结果，重复验收覆盖同名文件，不累加日期归档。测试脚本自动创建所需目录。测试、浏览器 profile 和 npm 临时缓存位于 `/tmp/ai-work/`，交付前删除。未获用户明确指令时，不自动提交或推送。

更多：`docs/DESIGN.md`、`docs/OPERATIONS.md`、`docs/ACCEPTANCE.md`。
