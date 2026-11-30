import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';

mkdirSync('/tmp/ai-work', { recursive: true });
mkdirSync('evidence', { recursive: true });

const temporary = mkdtempSync('/tmp/ai-work/yejian-accounts-');
const port = 44321;
const server = spawn(process.execPath, ['server/index.mjs'], {
  env: { ...process.env, PORT: String(port), DATA_DIR: temporary },
  stdio: 'ignore',
});
const password = randomBytes(24).toString('base64url');
let browser;
const checks = [];
const record = (value) => {
  checks.push(value);
  console.log('PASS:', value);
};
async function register(page, name, email) {
  await page.getByLabel('你的称呼', { exact: true }).fill(name);
  await page.getByLabel('邮箱地址', { exact: true }).fill(email);
  await page.getByLabel('密码', { exact: true }).fill(password);
  await page.getByRole('button', { name: '创建账号并保存笔记', exact: true }).click();
  await page
    .getByRole('heading', { name: '让每一页，都跟着你', exact: true })
    .waitFor({ state: 'hidden' });
}
try {
  for (let attempt = 0; attempt < 80; attempt++) {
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
  const ownerContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  const owner = await ownerContext.newPage();
  await owner.goto(`http://127.0.0.1:${port}`);
  await owner.getByRole('heading', { name: '你的知识库' }).waitFor();
  await owner.getByRole('button', { name: '账号设置', exact: true }).click();
  await register(owner, '验收管理员', 'browser-owner@example.test');
  assert.equal(
    (await (await ownerContext.request.get(`http://127.0.0.1:${port}/api/bootstrap`)).json()).notes
      .length,
    8,
  );
  record('通过注册表单升级访客，笔记完整保留');
  await owner.getByRole('button', { name: '账号设置', exact: true }).click();
  await owner.getByRole('button').filter({ hasText: '团队成员与邀请' }).click();
  await owner.getByLabel('新成员权限', { exact: true }).selectOption('viewer');
  await owner.getByRole('button', { name: '生成邀请链接', exact: true }).click();
  const link = await owner.getByLabel('团队邀请链接', { exact: true }).inputValue();
  assert.ok(link.includes('?invite='));
  record('管理员可从设置生成只读团队邀请');
  const viewerContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  const viewer = await viewerContext.newPage();
  await viewer.goto(link);
  await viewer.getByRole('button', { name: '先注册或登录', exact: true }).click();
  await register(viewer, '验收只读成员', 'browser-viewer@example.test');
  await viewer.getByRole('button', { name: '加入团队空间', exact: true }).click();
  await viewer.getByRole('dialog').waitFor({ state: 'hidden' });
  assert.equal(
    (await (await viewerContext.request.get(`http://127.0.0.1:${port}/api/bootstrap`)).json())
      .workspace.role,
    'viewer',
  );
  assert.equal(
    await viewer.getByRole('button', { name: '新建笔记', exact: false }).first().isDisabled(),
    true,
  );
  await viewer.getByRole('button', { name: '产品设计原则', exact: true }).first().click();
  assert.equal(
    await viewer
      .getByRole('textbox', { name: '笔记正文', exact: true })
      .getAttribute('contenteditable'),
    'false',
  );
  assert.equal(await viewer.getByRole('button', { name: '粗体', exact: true }).isDisabled(), true);
  record('邀请注册后自动继续加入；只读成员无法编辑');
  await owner.getByRole('button', { name: '关闭弹窗', exact: true }).click();
  await owner.getByRole('button', { name: '账号设置', exact: true }).click();
  await owner.getByRole('button').filter({ hasText: '退出登录' }).click();
  await owner.getByRole('heading', { name: '你的知识库' }).waitFor();
  await owner.getByRole('button', { name: '账号设置', exact: true }).click();
  await owner.getByRole('button', { name: '登录账号', exact: true }).click();
  await owner.getByLabel('邮箱地址', { exact: true }).fill('browser-owner@example.test');
  await owner.getByLabel('密码', { exact: true }).fill(password);
  await owner.getByRole('button', { name: '登录工作空间', exact: true }).click();
  await owner.getByRole('dialog').waitFor({ state: 'hidden' });
  const current = await (
    await ownerContext.request.get(`http://127.0.0.1:${port}/api/bootstrap`)
  ).json();
  assert.equal(current.user.name, '验收管理员');
  assert.equal(current.workspace.role, 'owner');
  record('退出后可用登录表单返回原有账号与空间');
  writeFileSync('evidence/accounts.json', JSON.stringify({ checks, ok: true }, null, 2));
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
  await new Promise((resolve) => server.once('exit', resolve));
  rmSync(temporary, { recursive: true, force: true });
}
