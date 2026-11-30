import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import AxeBuilder from '@axe-core/playwright';

mkdirSync('/tmp/ai-work', { recursive: true });
mkdirSync('evidence', { recursive: true });

const dataDir = mkdtempSync('/tmp/ai-work/yejian-browser-');
const port = 44320;
const server = spawn(process.execPath, ['server/index.mjs'], {
  env: { ...process.env, PORT: String(port), DATA_DIR: dataDir },
  stdio: 'ignore',
});
let browser;
const report = { checks: [], viewports: [], errors: [], generated_at: new Date().toISOString() };
const record = (value) => {
  report.checks.push(value);
  console.log('PASS:', value);
};
try {
  for (let count = 0; count < 80; count++) {
    try {
      if ((await fetch(`http://127.0.0.1:${port}/api/health`)).ok) break;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  browser = await chromium.launch({
    headless: true,
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => report.errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') report.errors.push(message.text());
  });
  await page.goto(`http://127.0.0.1:${port}`);
  await page.getByRole('heading', { name: '你的知识库' }).waitFor();
  await page.screenshot({ path: 'evidence/desktop.png', fullPage: true });
  record('工作台载入并展示真实知识库和笔记');
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  report.accessibility = accessibility.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    description: v.description,
    nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })),
  }));
  writeFileSync('evidence/accessibility.json', JSON.stringify(report.accessibility, null, 2));
  assert.equal(accessibility.violations.length, 0, JSON.stringify(report.accessibility));
  record('WCAG 2 A/AA 自动检查无违规');
  await page.getByRole('button', { name: '新建笔记', exact: false }).first().click();
  await page.getByRole('textbox', { name: '笔记标题', exact: true }).fill('浏览器验收笔记');
  const editor = page.getByRole('textbox', { name: '笔记正文', exact: true });
  await editor.fill('这是通过浏览器写入并保存的内容。');
  await page.getByRole('textbox', { name: '笔记标签', exact: true }).fill('浏览器, 验收');
  await page.getByRole('status').filter({ hasText: '所有更改已保存' }).waitFor();
  await page.getByRole('button', { name: '返回笔记', exact: true }).click();
  await page.reload();
  await page.getByRole('button', { name: '浏览器验收笔记', exact: true }).last().click();
  assert.equal(
    await page.getByRole('textbox', { name: '笔记标题', exact: true }).inputValue(),
    '浏览器验收笔记',
  );
  assert.ok(
    (await page.getByRole('textbox', { name: '笔记正文', exact: true }).innerText()).includes(
      '浏览器写入',
    ),
  );
  await page.screenshot({ path: 'evidence/editor.png', fullPage: true });
  record('新建、编辑、自动保存与刷新持久化');
  await page.getByRole('button', { name: '粗体', exact: true }).click();
  await editor.click();
  await page.keyboard.press('End');
  await page.keyboard.type(' Bold text');
  await page.getByRole('status').filter({ hasText: '所有更改已保存' }).waitFor();
  record('富文本工具栏可操作');
  await page.getByRole('button', { name: '笔记操作', exact: true }).click();
  await page.getByRole('button', { name: '版本历史', exact: true }).click();
  await page.getByRole('heading', { name: '版本历史', exact: true }).waitFor();
  assert.ok((await page.getByRole('button', { name: '恢复此版本', exact: true }).count()) > 0);
  await page.getByRole('button', { name: '关闭弹窗', exact: true }).click();
  record('版本历史可以查看');
  await editor.fill('页面切换也能保存，立即离开编辑器。');
  await page.getByRole('button', { name: '全部笔记', exact: false }).first().click();
  await page.getByRole('heading', { name: '全部笔记', exact: false }).waitFor();
  await page.getByRole('button', { name: '浏览器验收笔记', exact: true }).last().click();
  assert.ok(
    (await page.getByRole('textbox', { name: '笔记正文', exact: true }).innerText()).includes(
      '页面切换也能保存',
    ),
  );
  record('未完成自动保存时切换页面会先保存笔记');
  await page.getByRole('button', { name: '笔记操作', exact: true }).click();
  await page.getByRole('button', { name: '移入回收站', exact: true }).click();
  await page.getByRole('button', { name: '回收站', exact: true }).click();
  await page.getByRole('button', { name: '恢复：浏览器验收笔记', exact: true }).click();
  await page.getByRole('heading', { name: '回收站是空的', exact: true }).waitFor();
  record('移入回收站并恢复笔记');
  await page.keyboard.press('Control+k');
  await page.getByRole('textbox', { name: '搜索所有笔记', exact: true }).fill('浏览器验收笔记');
  await page.getByRole('button').filter({ hasText: '浏览器验收笔记' }).click();
  await page.getByRole('textbox', { name: '笔记标题', exact: true }).waitFor();
  record('全局搜索和键盘快捷键');
  await page.getByRole('button', { name: '返回笔记', exact: true }).click();
  await page.getByRole('button', { name: '页间首页', exact: true }).click();
  await page.getByRole('button', { name: '新建知识库', exact: true }).first().click();
  await page.getByLabel('知识库名称', { exact: true }).fill('浏览器知识库');
  await page.getByLabel('一句话介绍', { exact: true }).fill('通过浏览器创建的分类空间');
  await page.getByRole('button', { name: '创建知识库', exact: true }).click();
  await page.getByRole('button').filter({ hasText: '浏览器知识库' }).first().waitFor();
  record('创建知识库');
  await page.getByRole('button', { name: '模板中心', exact: true }).click();
  await page.getByRole('button').filter({ hasText: '项目计划' }).click();
  await page.getByRole('textbox', { name: '笔记标题', exact: true }).waitFor();
  assert.equal(
    await page.getByRole('textbox', { name: '笔记标题', exact: true }).inputValue(),
    '项目计划',
  );
  assert.ok(
    (await page.getByRole('textbox', { name: '笔记正文', exact: true }).innerText()).includes(
      '关键里程碑',
    ),
  );
  record('模板生成可编辑笔记');
  await page.getByRole('button', { name: '返回笔记', exact: true }).click();
  await page.getByRole('button', { name: '页间首页', exact: true }).click();
  const guestContext = await browser.newContext();
  const isolated = await guestContext.request.get(`http://127.0.0.1:${port}/api/bootstrap`);
  const isolatedData = await isolated.json();
  assert.ok(!isolatedData.notes.some((note) => note.title === '浏览器验收笔记'));
  await guestContext.close();
  record('不同浏览器会话的数据相互隔离');
  for (const [width, height] of [
    [1440, 900],
    [1280, 800],
    [1024, 768],
    [1000, 800],
    [901, 900],
    [900, 900],
    [896, 900],
    [820, 1180],
    [768, 1024],
    [650, 900],
    [640, 900],
    [390, 844],
    [375, 812],
    [320, 780],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(100);
    const layout = await page.evaluate(() => ({
      width: innerWidth,
      scroll: document.documentElement.scrollWidth,
      heading: document.querySelector('h1')?.getBoundingClientRect().width,
    }));
    assert.ok(layout.scroll <= width + 1, `horizontal overflow at ${width}: ${layout.scroll}`);
    report.viewports.push({ width, height, overflow: false });
    if (width === 390) {
      await page.screenshot({ path: 'evidence/mobile.png', fullPage: true });
      await page.getByRole('button', { name: '打开导航', exact: true }).click();
      await page.getByRole('button', { name: '全部笔记', exact: false }).first().click();
      await page.getByRole('heading', { name: '全部笔记', exact: false }).waitFor();
      await page.getByRole('button', { name: '新建笔记', exact: false }).first().click();
      await page.getByRole('textbox', { name: '笔记标题', exact: true }).fill('手机端笔记');
      await page
        .getByRole('textbox', { name: '笔记正文', exact: true })
        .fill('在手机尺寸下继续记录。');
      await page.getByRole('status').filter({ hasText: '所有更改已保存' }).waitFor();
      await page.screenshot({ path: 'evidence/mobile-editor.png', fullPage: true });
      await page.getByRole('button', { name: '返回笔记', exact: true }).click();
    }
  }
  record('1440 / 1024 / 820 / 768 / 390 / 320 宽度无横向溢出，手机导航与编辑可用');
  assert.equal(report.errors.length, 0, JSON.stringify(report.errors));
  record('无浏览器运行错误');
  writeFileSync('evidence/browser.json', JSON.stringify(report, null, 2));
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
  await new Promise((resolve) => server.once('exit', resolve));
  rmSync(dataDir, { recursive: true, force: true });
}
