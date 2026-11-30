GATE: OPEN 34 (rounds used up)

# 页间 · 最终部署验收

公网：https://4310-agqxrkifcqontrbmkfwxpuwqym.instabox.tech

源码：`/data/workspace/folio-notes`。部署在 Instabox two，独立端口 4310，独立 systemd 单元 `yejian-notes.service`。

本文记录 2026-11-29 的部署验收。引用的 `evidence/` 文件仅保留在 two 上，不随 GitHub 源码仓库发布。仓库导入检查另见 `docs/OPERATIONS.md`。

## 实际功能验证

- `npm run build` 与格式检查通过。API 生命周期测试 10/10 通过。
- 浏览器核心流程 13 项通过，浏览器运行错误为 0。
- 账号与邀请表单 4 项通过：访客升级保留笔记、生成只读邀请、注册后继续加入、只读限制、退出后登录。
- 14 种视口宽度无文档横向溢出，包含 1440、1280、1024、1000、901、900、896、820、768、650、640、390、375、320。手机导航与编辑均通过。
- axe WCAG 2 A/AA 与 WCAG 2.1 AA 自动检查 0 项违规。这是自动检查结果，不代表完整人工可访问性认证。
- 公网 HTTPS 200，页面标题及所有静态资源可访问，实际创建/更新/删除验收笔记通过。Cookie 的 HttpOnly、Secure、SameSite=Lax 均确认；CSP 和框架保护响应头存在。
- SQLite 持久化、版本历史、过期版本拒绝覆盖、跨空间隔离、只读授权、回收站恢复和安全 HTML 过滤均有集成覆盖。

## 视觉与性能

类型：software 团队笔记工作台。暖白纸面、森林绿强调色、Inter 与系统中文无衬线。分类用绿/蓝/麦黄；界面为固定侧栏与真实笔记列表，主操作是新建笔记。

Voice: technical-dry，中文短句，每个控件说明真实动作。产品名称为内部暂定「页间」，未做商标或域名检索（见 names.json）。没有虚构客户、业务数字、价格或团队成员；预置笔记明确属于独立演示空间。

1440、1024、820、768、390 的最终截图在 `evidence/view-*.png`。最终截图由 Playwright 直接捕获未修改的页面；营销页截图工具在固定布局的拼接处理上会裁掉组件，故不以其拼接图作为工作台的最终基线。可见预览边界与标签/页脚无重叠，见 `evidence/layout.json`。

性能检查 0 FAIL、9 WARN。1440 / 390：布局偏移均 0.000，阻塞时间 0ms，无损坏请求，测试机 LCP 260 / 232ms；这些是云主机本地 CPU 下的相对测量，不是公网用户延迟承诺。

保留警告：封面约 560KiB，1600px 原图大于缩略图所需尺寸；封面未写 width/height（容器固定高度且 CLS 为 0）；编辑器与应用共约 695KiB JavaScript；手机端侧栏标志未 lazy 加载。源码与运行结果均保留，未为压低指标删减功能。

资源来源见 ASSETS.md；仅使用一张 Unsplash 森林封面、Inter 字体、Lucide 图标。没有待客户提供的素材槽位或外部表单地址；使用当前公网域名，不假设自有正式域名。

## 营销页面检查的适用边界

GATE 没有通过。剩余 34 条检查要求全屏营销 hero、每个区块独占一屏、营销导航和网格、推广按钮、滚动视觉，以及使用技能动效文件；本任务是实际笔记工作台。原始结果完整保留在 `evidence/design-gate.json` 和 `evidence/taste-gate-final.log`，未修改检测器，也没有隐藏界面以取得通过。

5 条精确豁免只针对正常的摘要省略和关闭的移动侧栏；最终 DOM 边界及截图验证没有可见文字重叠。

## 已豁免条目

- `cut-text`：div.notes-grid.pinned-grid > article.note-card.note-card-cover > div.note-card-body > p.note-excerpt "有些想法出现在会议结束之后，有些灵感来自路上的一次观察。先记录下来，再慢慢把它们"；Note previews intentionally use CSS line-clamp with an ellipsis. The checker projects hidden text ranges beyond the clipped preview. Screenshots and DOM bounds show no visible overlap; the complete content opens in the editor.
- `collide`：div.notes-grid.pinned-grid > article.note-card.note-card-cover > div.note-card-body > p.note-excerpt "有些想法出现在会议结束之后，有些灵感来自路上的一次观察。先记录下来，再慢慢把它们"；Note previews intentionally use CSS line-clamp with an ellipsis. The checker projects hidden text ranges beyond the clipped preview. Screenshots and DOM bounds show no visible overlap; the complete content opens in the editor.
- `collide`：div.notes-grid.pinned-grid > article.note-card:nth-of-type(2) > div.note-card-body > p.note-excerpt "先把问题说清楚设计的第一步，是确认我们正在为谁解决什么问题。每一次取舍，都应该回"；Note previews intentionally use CSS line-clamp with an ellipsis. The checker projects hidden text ranges beyond the clipped preview. Screenshots and DOM bounds show no visible overlap; the complete content opens in the editor.
- `collide`：div.notes-grid.pinned-grid > article.note-card:nth-of-type(3) > div.note-card-body > p.note-excerpt "这次会议要解决什么同步项目进展，明确当前阻塞，并为每一项行动指定下一步。讨论记录"；Note previews intentionally use CSS line-clamp with an ellipsis. The checker projects hidden text ranges beyond the clipped preview. Screenshots and DOM bounds show no visible overlap; the complete content opens in the editor.
- `off-viewport`：div#root > div.app-shell > aside.sidebar "页间 yejian 团队版 我 我的工作空间 独立演示空间 搜索笔记 ⌘ K 我"；The inactive mobile navigation drawer is intentionally translated off canvas and is inert with aria-hidden. All 14 tested viewport widths have no document overflow; opening the drawer puts it inside the viewport.

## 仍开放的检查（逐项保留）

1. `hero-fill` — main#main > div.workspace-content > section.books-section "你的知识库 3"；the next section shows on the first screen: it starts at 249px on a 900px screen (the hero ends at 209px)
2. `flush` — div.workspace-content > section.books-section > div.books-grid > button.book-card.green "产品与设计 从最初的想法，到每一个体验细节 3 篇笔记"；its button sits 0px above the lower edge of section.books-section, where the ground changes to section.pinned-section
3. `nav` — div#root > div.app-shell > div.main-shell > header.topbar；the nav has no bar, and its pieces sit past the content's edges (1334-1404px against 290-1150px)
4. `text-only` — main#main > div.workspace-content > section.recent-section "最近编辑"；the closing section is only text: no picture, icon, mock or effect in it
5. `button-styles` — (one screen)；3 button styles on one screen: soft, outline #e5eadc ("# 产品思考"); soft, fill #e3ebda ("我的工作台"); soft, fill #2d654e ("新建笔记 ＋"); the odd one out: "新建笔记 ＋"
6. `button-styles` — (the page)；3 button styles on the page: soft, fill #e3ebda x1 ("我的工作台"); soft, outline #e5eadc x6 ("# 产品思考"); soft, fill #2d654e x1 ("新建笔记 ＋")
7. `cta` — main#main > div.workspace-content > section.recent-section "最近编辑"；the last section before the footer ends with no button
8. `off-grid` — div.main-shell > header.topbar > div.breadcrumbs > span "工作空间"；left edge at 310px, 20px off the page margin at 290px (7 elements, like h1)
9. `off-grid` — section.recent-section > div.notes-table > div.table-header > span:nth-of-type(1) "笔记名称"；left edge at 303px, 13px off the page margin at 290px (7 elements, like h2#recent-heading)
10. `motion-layer` — html[data-motion]；the page marks <html data-motion> but motion.css is not loaded: buttons, links, cards and photos answer nothing on hover
11. `section-tile` — main#main > div.workspace-content > div.page-heading "把想法，留在页间。"；the header and the first section fill 209px (0.23 screens at 1440x900; the section is 107px), shorter than the screen: the first screen shows 107px of it and 233px of the next section, its heading "你的知识库 3" on screen
12. `section-tile` — main#main > div.workspace-content > section.books-section "你的知识库 3"；the section is 233px tall (0.26 screens at 1440x900), shorter than the screen: its tile (the screen from its top) shows 233px of it and 260px of the next section, its heading "继续你的思考" on screen
13. `section-tile` — main#main > div.workspace-content > section.pinned-section "继续你的思考"；the section is 260px tall (0.29 screens at 1440x900), shorter than the screen: its tile, held at the page's end (scroll 443px) shows 260px of it and 475px of the next section, its heading "最近编辑" on screen
14. `section-tile` — main#main > div.workspace-content > section.recent-section "最近编辑"；the section is 475px tall (0.53 screens at 1440x900), shorter than the screen: its tile, held at the page's end (scroll 443px) shows 475px of it and 260px of the section above, its heading "继续你的思考" on screen
15. `run-on` — h2#books-heading "你的知识库3"；"你的知识库 | 3": the heading runs its first sentence into the grey second one with no stop
16. `moment-none` — (the page)；a software page (--type) deals no moment: every kind carries one, two on a long page (moments.md)
17. `hero-screen` — main#main > div.workspace-content "11月29日星期日把想法，留在页间。记录当下的灵感，连接散落的知识。每一次思考，"；the hero ends at 1343px on a 900px screen, 443px below the fold: it ends at the fold, 1px either way (SR-1)
18. `section-height` — main#main > div.workspace-content "11月29日星期日把想法，留在页间。记录当下的灵感，连接散落的知识。每一次思考，"；the section starts at 65px, 65px below the screen grid (0 x 900px): sections start on whole screens (SR-2)
19. `one-section` — main#main > div.workspace-content "11月29日星期日把想法，留在页间。记录当下的灵感，连接散落的知识。每一次思考，"；a <div> sits directly in <main>: every part of <main> is a <section> (SR-4)
20. `one-heading` — h2#books-heading "你的知识库3"；the hero holds an h2 (3): its heading is the h1, and an h2 opens the next section (SR-5)
21. `container-edges` — div#root > div.app-shell > div.main-shell > header.topbar "工作空间我的工作台云端已连接体"；the nav's content runs 310px from the left and 36px from the right (read from its outermost blocks: no .wrap): the page's container starts at 290px; 310 and 36px are not one margin; the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (SR-6)
22. `container-edges` — main#main > div.workspace-content "11月29日星期日把想法，留在页间。记录当下的灵感，连接散落的知识。每一次思考，"；the content of section 1 runs 290px from the left and 48px from the right (read from its outermost blocks: no .wrap): 290 and 48px are not one margin; the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (SR-6)
23. `container-edges` — a.skip-link "跳转到内容"；a <a> at the top of the page, outside header.nav, main, footer.closing and nav.actionbar (SR-6)
24. `container-edges` — div#root "页间yejian团队版我我的工作空间独立演示空间搜索笔记⌘ K我的工作台全部笔记"；a <div> at the top of the page, outside header.nav, main, footer.closing and nav.actionbar (and 1 more like it: "11月29日星期日把想法，留在页间。记录当下的灵") (SR-6)
25. `container-edges` — div.main-shell > header.topbar > div.topbar-right > button.topbar-avatar "体"；a box runs 1375-1404px, outside the container lines of the nav at 290-1392px: full width is for background layers and grounds only (SR-6)
26. `container-edges` — h2#books-heading > span "3"；1 text block starts on a left line at x 383, 93px from the container's left: text starts on the container's left, or on one split line (x 759, 853, 947) (SR-6)
27. `container-edges` — section.recent-section > div.notes-table > div.table-header > span:nth-of-type(1) "笔记名称"；1 text block starts on a left line at x 303, 13px from the container's left: text starts on the container's left, or on one split line (x 759, 853, 947) (and 1 more like it: "继续你的思考") (SR-6)
28. `row-lines` — div.workspace-content > section.recent-section > div.notes-table > div.note-row:nth-of-type(2) "让每一个好想法，都有迹可循产品与设计体体验者刚刚"；a row of 3 items: its first item starts at 991px, the container's left line at 290px; its last item ends at 1343px, the container's right line at 1392px (2px either way) (SR-7)
29. `row-lines` — div.workspace-content > section.recent-section > div.notes-table > div.note-row:nth-of-type(3) "产品设计原则产品与设计体体验者55 分钟前"；a row of 3 items: its first item starts at 991px, the container's left line at 290px; its last item ends at 1343px, the container's right line at 1392px (2px either way) (SR-7)
30. `row-lines` — div.workspace-content > section.recent-section > div.notes-table > div.note-row:nth-of-type(4) "团队周会 · 讨论与行动团队协作体体验者1 小时前"；a row of 3 items: its first item starts at 991px, the container's left line at 290px; its last item ends at 1343px, the container's right line at 1392px (2px either way) (and 4 more like it: "关于留白的一点思考产品与设计体体验者2 小时前", "阅读笔记：如何整理知识学习与灵感体体验者3 小时", "新成员入门指南团队协作体体验者4 小时前") (SR-7)
31. `flush` — div.workspace-content > section.books-section > div.books-grid > button.book-card.amber "学习与灵感 收藏值得反复阅读和思考的内容 2 篇笔记"；its button sits 0px above the lower edge of section.books-section, where the ground changes to section.pinned-section
32. `no-visual` — main#main > div.workspace-content > section.books-section "你的知识库 3"；no picture, effect or mock in this section; a feature section needs a visual
33. `no-visual` — main#main > div.workspace-content > section.pinned-section "继续你的思考"；pictures, effects and mocks cover 13% of this section; a feature section needs a visual (about 25% or more)
34. `container` — page；no .wrap

## 交付边界

具备账号、团队角色、笔记持久化和版本保护；没有 SSO、MFA、邮箱验证/邮件找回、成员移除、组织审计、自动异机备份、多人实时编辑或离线同步。没有作企业合规认证承诺。

Instabox 机器暂停或停止时，公网 URL 不响应；恢复 two 后继续使用。没有安装保活程序。

生成于：2026-11-29T17:50:40.644184+00:00
