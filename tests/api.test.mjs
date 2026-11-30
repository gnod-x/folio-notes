import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

mkdirSync('/tmp/ai-work', { recursive: true });

const temporary = mkdtempSync('/tmp/ai-work/yejian-api-');
const port = 44319;
const server = spawn(process.execPath, ['server/index.mjs'], {
  env: { ...process.env, PORT: String(port), DATA_DIR: temporary },
  stdio: ['ignore', 'ignore', 'pipe'],
});
let errors = '';
server.stderr.on('data', (chunk) => {
  errors += chunk;
});
const base = `http://127.0.0.1:${port}/api`;
const ready = async () => {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      if ((await fetch(`${base}/health`)).ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('Test server did not start: ' + errors.slice(0, 500));
};
function client() {
  let cookie = '';
  return async (path, options = {}) => {
    const response = await fetch(base + path, {
      ...options,
      headers: { 'Content-Type': 'application/json', Cookie: cookie, ...options.headers },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    const set = response.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: response.status, data: await response.json(), headers: response.headers };
  };
}

test('Workspace, editor, account and authorization lifecycle', async (t) => {
  await ready();
  const alice = client(),
    bob = client(),
    anonymous = client();
  let initial, other, note;
  const password = randomBytes(18).toString('base64url');
  await t.test('creates isolated visitor workspaces and secure cookie attributes', async () => {
    initial = await alice('/bootstrap');
    other = await bob('/bootstrap');
    assert.equal(initial.status, 200);
    assert.equal(initial.data.notes.length, 8);
    assert.notEqual(initial.data.workspace.id, other.data.workspace.id);
    assert.match(initial.headers.get('set-cookie'), /HttpOnly/);
    assert.match(initial.headers.get('set-cookie'), /SameSite=Lax/);
  });
  await t.test('requires a session and rejects cross-origin mutations', async () => {
    assert.equal(
      (await anonymous('/notes', { method: 'POST', body: { title: 'denied' } })).status,
      401,
    );
    assert.equal(
      (
        await alice('/notes', {
          method: 'POST',
          headers: { Origin: 'https://untrusted.example' },
          body: { title: 'denied' },
        })
      ).status,
      403,
    );
  });
  await t.test('creates a notebook and strips unsafe HTML', async () => {
    const book = await alice('/notebooks', {
      method: 'POST',
      body: { name: '验收知识库', description: 'Integration test', color: 'blue' },
    });
    assert.equal(book.status, 201);
    const result = await alice('/notes', {
      method: 'POST',
      body: {
        title: '验收笔记',
        notebook_id: book.data.id,
        content:
          '<h2>真实保存</h2><p onclick="bad()">内容</p><script>alert(1)</script><a href="javascript:alert(1)">link</a>',
        tags: ['验收'],
      },
    });
    assert.equal(result.status, 201);
    note = result.data;
    assert.doesNotMatch(note.content, /script|onclick|javascript:/);
  });
  await t.test('prevents cross-workspace access and notebook injection', async () => {
    assert.equal(
      (
        await bob(`/notes/${note.id}`, {
          method: 'PUT',
          body: { version: note.version, title: 'forbidden' },
        })
      ).status,
      404,
    );
    assert.equal((await bob(`/notes/${note.id}`, { method: 'DELETE' })).status, 404);
    assert.equal(
      (await alice('/notes', { method: 'POST', body: { notebook_id: other.data.notebooks[0].id } }))
        .status,
      400,
    );
  });
  await t.test('preserves revisions and rejects outdated writes', async () => {
    const result = await alice(`/notes/${note.id}`, {
      method: 'PUT',
      body: {
        version: note.version,
        title: '已修改的验收笔记',
        content: '<p>新的正文</p>',
        pinned: true,
      },
    });
    assert.equal(result.status, 200);
    assert.equal(result.data.version, note.version + 1);
    assert.equal(
      (
        await alice(`/notes/${note.id}`, {
          method: 'PUT',
          body: { version: note.version, title: '过期更新' },
        })
      ).status,
      409,
    );
    const revisions = await alice(`/notes/${note.id}/revisions`);
    assert.equal(revisions.data.length, 1);
    assert.equal(revisions.data[0].title, '验收笔记');
    note = result.data;
    const loaded = await alice('/bootstrap');
    assert.equal(loaded.data.notes.find((n) => n.id === note.id).content, '<p>新的正文</p>');
  });
  await t.test('supports soft deletion, restore and guarded permanent deletion', async () => {
    assert.equal(
      (await alice(`/notes/${note.id}?permanent=true`, { method: 'DELETE' })).status,
      400,
    );
    assert.equal((await alice(`/notes/${note.id}`, { method: 'DELETE' })).status, 200);
    let current = (await alice('/bootstrap')).data.notes.find((n) => n.id === note.id);
    assert.ok(current.deleted_at);
    assert.equal((await alice(`/notes/${note.id}/restore`, { method: 'POST' })).status, 200);
    current = (await alice('/bootstrap')).data.notes.find((n) => n.id === note.id);
    assert.equal(current.deleted_at, null);
  });
  await t.test('upgrades visitors without losing notes and supports login', async () => {
    assert.equal(
      (
        await alice('/auth/register', {
          method: 'POST',
          body: { name: '验收管理员', email: 'owner@example.test', password },
        })
      ).status,
      200,
    );
    assert.equal((await alice('/bootstrap')).data.notes.length, 9);
    assert.equal(
      (
        await bob('/auth/register', {
          method: 'POST',
          body: { name: '验收只读者', email: 'reader@example.test', password },
        })
      ).status,
      200,
    );
    const login = client();
    assert.equal(
      (
        await login('/auth/login', {
          method: 'POST',
          body: { email: 'owner@example.test', password: 'incorrect-password' },
        })
      ).status,
      401,
    );
    assert.equal(
      (
        await login('/auth/login', {
          method: 'POST',
          body: { email: 'owner@example.test', password },
        })
      ).status,
      200,
    );
    assert.equal((await login('/bootstrap')).data.user.name, '验收管理员');
  });
  await t.test('enforces viewer permissions after accepting an invitation', async () => {
    const invitation = await alice('/invites', { method: 'POST', body: { role: 'viewer' } });
    assert.equal(invitation.status, 200);
    assert.equal(
      (await bob(`/invites/${invitation.data.token}/join`, { method: 'POST' })).status,
      200,
    );
    const shared = await bob('/bootstrap');
    assert.equal(shared.data.workspace.id, initial.data.workspace.id);
    assert.equal(shared.data.workspace.role, 'viewer');
    assert.equal((await bob('/notes', { method: 'POST', body: { title: 'blocked' } })).status, 403);
    assert.equal((await bob(`/notes/${note.id}`, { method: 'DELETE' })).status, 403);
    assert.equal(
      (await bob('/workspace', { method: 'PATCH', body: { name: 'blocked' } })).status,
      403,
    );
    assert.equal((await bob('/invites', { method: 'POST', body: {} })).status, 403);
    assert.equal((await bob('/export')).status, 200);
  });
  await t.test('deletes discarded notes and exports complete content', async () => {
    await alice(`/notes/${note.id}`, { method: 'DELETE' });
    assert.equal(
      (await alice(`/notes/${note.id}?permanent=true`, { method: 'DELETE' })).status,
      200,
    );
    const exported = await alice('/export');
    assert.equal(exported.data.format, 'yejian-v1');
    assert.equal(exported.data.notes.length, 8);
  });
});

test.after(async () => {
  server.kill('SIGTERM');
  await new Promise((resolve) => server.once('exit', resolve));
  rmSync(temporary, { recursive: true, force: true });
});
