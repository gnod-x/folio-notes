# 运行与维护

公网链接：https://4310-agqxrkifcqontrbmkfwxpuwqym.instabox.tech

## 运行位置

源码：`/data/workspace/folio-notes`。Node 22.23.3。端口 4310。服务单元原文件 `deploy/yejian-notes.service` 安装到 `/etc/systemd/system/yejian-notes.service`，开机自动启动，异常退出自动重启，内存上限 512MiB，CPU 上限 150%。不运行保活脚本。

```bash
systemctl status yejian-notes.service
sudo journalctl -u yejian-notes.service -n 50 --no-pager
curl --fail http://127.0.0.1:4310/api/health
npm run build
sudo systemctl restart yejian-notes.service
```

远程查看：`instabox exec two -- <命令>`。机器暂停后，使用 `instabox resume two` 恢复；从停止状态启动后由 systemd 启动应用。Instabox 免费档会空闲暂停，也存在平台运行时长限制；HTTPS 映射保留，机器运行时才响应。

## 存储与恢复

业务数据库：`var/notes.sqlite`，以及运行期 `-wal`、`-shm`；目录权限由服务 UMask 0077 保护。不要把数据库放进 git、公开静态目录或验收材料。

在线一致性备份应使用 SQLite backup API 或 `VACUUM INTO` 写到私有位置；禁止只复制运行中的主数据库。此部署尚未配置自动异机备份。注册用户可从设置导出整个空间 JSON，也可在笔记菜单导出 HTML。

## 安全与权限

各访客的工作空间独立；已注册账号可加入多个空间，空间访问由 membership 校验。owner 可修改空间名和创建邀请；editor 可编辑知识库和笔记；viewer 可阅读和导出。个人资料允许用户更新自己的称呼。

密码使用随机盐 + scrypt，Cookie 为 HttpOnly、SameSite=Lax，HTTPS 下 Secure；session / invite 只存摘要。所有 SQL 参数化。正文在写入时 sanitize-html 过滤，Helmet 生成 CSP 等安全响应头。写请求检查 Origin 和 Sec-Fetch-Site。API 有频率限制；每空间最多 50 个知识库，演示空间 100 篇、注册空间 2000 篇笔记。

不支持 SSO、MFA、邮箱验证、邮件找回密码、成员移除、组织审计、全量导入、端到端加密、多人实时编辑或离线同步。没有外部邮件、AI 或付费服务集成。此版本不可宣称已通过企业安全审计或满足某项合规认证。

## 维护与验证

```bash
npm test
INSTABOX_HEADLESS=1 npm run test:e2e
INSTABOX_HEADLESS=1 npm run test:accounts
```

API 测试用 44319，浏览器测试用 44320，账号邀请测试用 44321，数据是 `/tmp/ai-work/` 下各自独立的 SQLite；退出时删除。测试脚本会自动创建临时父目录及所需的 evidence 目录。浏览器使用系统 Chromium，验收不依赖桌面。evidence 同名文件覆盖，不创建无限归档。

运行依赖与当前 dist 属于现役产物，保留。临时技能副本、npm 安装缓存、Chrome profile 在交付时清理；不删除机器上其他项目、平台文件或缓存。

## 视觉资源

字体 Inter 自托管，SIL OFL；中文使用系统无衬线。Lucide 图标为 ISC。森林封面来自 Unsplash 图像 `photo-1441974231531-c6227db76b6e`，URL 与许可来源保存在 `docs/ASSETS.md`，帮助弹窗提供统一来源链接。

## 源码版本管理

源码仓库包含应用源码、静态资源、测试、部署示例与文档。数据库 `var/`、现役依赖 `node_modules/`、构建目录 `dist/`、`.env` 本地配置、`evidence/` 和 `.taste-skill/` 均被 Git 忽略；two 上的现役文件按原规则保留。新环境按根目录 README 安装依赖、构建及运行，已有笔记需独立恢复数据库。

### 2026-11-30 仓库导入核验

补充根目录 README 和源码忽略规则，修复新克隆时测试缺少临时父目录或 evidence 目录的问题。格式检查、生产构建、API 生命周期 10 项、浏览器核心流程 13 项、账号邀请 4 项均通过；capture 脚本语法检查通过。应用功能与生产数据库路径未调整。
