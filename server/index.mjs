import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import sanitizeHtml from 'sanitize-html';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID, createHash, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seedWorkspace } from './seed.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = process.env.DATA_DIR || path.join(root, 'var');
mkdirSync(dataDir, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(path.join(dataDir, 'notes.sqlite'));
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, email TEXT UNIQUE, password_hash TEXT,
    name TEXT NOT NULL, guest INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS workspaces (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS members (
    workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK(role IN ('owner','editor','viewer')),
    PRIMARY KEY (workspace_id, user_id)
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS notebooks (
    id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    name TEXT NOT NULL, color TEXT NOT NULL DEFAULT 'green', icon TEXT NOT NULL DEFAULT 'Folder',
    description TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    notebook_id TEXT REFERENCES notebooks(id) ON DELETE SET NULL,
    title TEXT NOT NULL DEFAULT '', content TEXT NOT NULL DEFAULT '', icon TEXT NOT NULL DEFAULT 'FileText',
    tags TEXT NOT NULL DEFAULT '[]', pinned INTEGER NOT NULL DEFAULT 0,
    cover TEXT NOT NULL DEFAULT '', deleted_at INTEGER, version INTEGER NOT NULL DEFAULT 1,
    created_by TEXT NOT NULL REFERENCES users(id), updated_by TEXT NOT NULL REFERENCES users(id),
    created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS notes_workspace ON notes(workspace_id, updated_at DESC);
  CREATE TABLE IF NOT EXISTS revisions (
    id TEXT PRIMARY KEY, note_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
    title TEXT NOT NULL, content TEXT NOT NULL, version INTEGER NOT NULL, created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS invites (
    token_hash TEXT PRIMARY KEY, workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK(role IN ('editor','viewer')), expires_at INTEGER NOT NULL, uses INTEGER NOT NULL DEFAULT 0
  );
`);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        fontSrc: ["'self'"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: null,
      },
    },
  }),
);
app.use(express.json({ limit: '2mb' }));
app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
const hash = (value) => createHash('sha256').update(value).digest('hex');
const fail = (status, message) => Object.assign(new Error(message), { status });
const text = (value, max = 200) =>
  String(value ?? '')
    .trim()
    .slice(0, max);
const cookieName = 'yejian_session';
const sessionDays = 30;

app.use('/api', (req, _res, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const origin = req.get('origin');
    const allowedHosts = [req.get('host'), req.get('x-forwarded-host')].filter(Boolean);
    if (origin && !allowedHosts.includes(new URL(origin).host))
      return next(fail(403, '请求来源无效，请刷新页面后重试。'));
    if (req.get('sec-fetch-site') === 'cross-site') return next(fail(403, '不允许跨站请求。'));
  }
  next();
});
app.use(
  '/api',
  rateLimit({
    windowMs: 60000,
    limit: 240,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: '操作太频繁，请稍后重试。' },
  }),
);
const authLimiter = rateLimit({
  windowMs: 15 * 60000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: '登录尝试过多，请 15 分钟后重试。' },
});
const guestLimiter = rateLimit({
  windowMs: 3600000,
  limit: 100,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: '创建演示空间过于频繁，请稍后再试。' },
});

function getSession(req) {
  const cookies = Object.fromEntries(
    (req.get('cookie') || '').split(';').map((v) => v.trim().split('=')),
  );
  const token = cookies[cookieName];
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  return db
    .prepare(
      `SELECT s.*, u.name, u.email, u.guest, m.role, w.name AS workspace_name
    FROM sessions s JOIN users u ON u.id=s.user_id JOIN workspaces w ON w.id=s.workspace_id
    JOIN members m ON m.user_id=s.user_id AND m.workspace_id=s.workspace_id
    WHERE s.token_hash=? AND s.expires_at>?`,
    )
    .get(hash(token), Date.now());
}
function createSession(req, res, userId, workspaceId) {
  const token = randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions VALUES (?, ?, ?, ?)').run(
    hash(token),
    userId,
    workspaceId,
    Date.now() + sessionDays * 86400000,
  );
  res.cookie(cookieName, token, {
    httpOnly: true,
    secure: req.secure || req.get('x-forwarded-proto') === 'https',
    sameSite: 'lax',
    maxAge: sessionDays * 86400000,
    path: '/',
  });
  return token;
}
function required(req, _res, next) {
  req.session = getSession(req);
  if (!req.session) return next(fail(401, '会话已过期，请刷新页面或重新登录。'));
  next();
}
function editor(req, _res, next) {
  if (req.session.role === 'viewer') return next(fail(403, '你在此空间拥有只读权限。'));
  next();
}
function owner(req, _res, next) {
  if (req.session.role !== 'owner') return next(fail(403, '只有空间管理员可以执行此操作。'));
  next();
}
function noteById(req) {
  const note = db
    .prepare('SELECT * FROM notes WHERE id=? AND workspace_id=?')
    .get(req.params.id, req.session.workspace_id);
  if (!note) throw fail(404, '这篇笔记不存在，或你没有访问权限。');
  return note;
}
const cleanContent = (value) =>
  sanitizeHtml(String(value ?? '').slice(0, 1000000), {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, 's', 'mark', 'input', 'label'],
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      '*': ['data-type', 'data-checked'],
      a: ['href', 'target', 'rel'],
      input: ['type', 'checked', 'disabled'],
      code: ['class'],
      span: ['class'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    transformTags: {
      a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer', target: '_blank' }),
    },
  });
function pack(note) {
  return { ...note, tags: JSON.parse(note.tags), pinned: Boolean(note.pinned) };
}
function payload(session) {
  const workspaces = db
    .prepare(
      `SELECT w.id, w.name, m.role FROM workspaces w JOIN members m ON m.workspace_id=w.id WHERE m.user_id=? ORDER BY w.created_at`,
    )
    .all(session.user_id);
  return {
    user: {
      id: session.user_id,
      name: session.name,
      email: session.email,
      guest: Boolean(session.guest),
    },
    workspace: { id: session.workspace_id, name: session.workspace_name, role: session.role },
    workspaces,
    notebooks: db
      .prepare('SELECT * FROM notebooks WHERE workspace_id=? ORDER BY created_at')
      .all(session.workspace_id),
    notes: db
      .prepare(
        `SELECT n.*, u.name AS author FROM notes n JOIN users u ON n.updated_by=u.id WHERE n.workspace_id=? ORDER BY n.updated_at DESC`,
      )
      .all(session.workspace_id)
      .map(pack),
  };
}

app.get('/api/health', (_req, res) => {
  db.prepare('SELECT 1').get();
  res.json({ ok: true, service: 'yejian-notes' });
});
app.get('/api/bootstrap', (req, res, next) => {
  const session = getSession(req);
  if (session) return res.json(payload(session));
  guestLimiter(req, res, () => {
    try {
      const userId = randomUUID(),
        workspaceId = randomUUID(),
        now = Date.now();
      db.exec('BEGIN');
      try {
        db.prepare('INSERT INTO users (id, name, guest, created_at) VALUES (?, ?, 1, ?)').run(
          userId,
          '体验者',
          now,
        );
        db.prepare('INSERT INTO workspaces VALUES (?, ?, ?)').run(workspaceId, '我的工作空间', now);
        db.prepare('INSERT INTO members VALUES (?, ?, ?)').run(workspaceId, userId, 'owner');
        seedWorkspace(db, workspaceId, userId);
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
      const token = createSession(req, res, userId, workspaceId);
      req.headers.cookie = `${cookieName}=${token}`;
      res.json(payload(getSession(req)));
    } catch (err) {
      next(err);
    }
  });
});
app.post('/api/auth/register', authLimiter, required, (req, res) => {
  const email = text(req.body.email, 254).toLowerCase();
  const name = text(req.body.name, 40);
  const password = String(req.body.password || '');
  if (!name) throw fail(400, '请填写你的称呼。');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw fail(400, '请输入有效的邮箱地址。');
  if (password.length < 10 || password.length > 128) throw fail(400, '密码需要 10–128 个字符。');
  if (!req.session.guest) throw fail(400, '当前账号已注册。');
  if (db.prepare('SELECT id FROM users WHERE email=?').get(email))
    throw fail(409, '这个邮箱已注册，请直接登录。');
  const salt = randomBytes(16).toString('hex');
  const passwordHash = `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
  db.prepare('UPDATE users SET name=?, email=?, password_hash=?, guest=0 WHERE id=?').run(
    name,
    email,
    passwordHash,
    req.session.user_id,
  );
  db.prepare('DELETE FROM sessions WHERE user_id=?').run(req.session.user_id);
  createSession(req, res, req.session.user_id, req.session.workspace_id);
  res.json({ ok: true });
});
app.post('/api/auth/login', authLimiter, (req, res) => {
  const user = db
    .prepare('SELECT * FROM users WHERE email=?')
    .get(text(req.body.email, 254).toLowerCase());
  const password = String(req.body.password || '');
  if (password.length > 128) throw fail(400, '密码长度无效。');
  const [salt, stored] = (user?.password_hash || 'dummy:').split(':');
  const computed = scryptSync(password, salt, 64);
  if (!user || !stored || !timingSafeEqual(Buffer.from(stored, 'hex'), computed))
    throw fail(401, '邮箱或密码不正确。');
  const member = db
    .prepare('SELECT workspace_id FROM members WHERE user_id=? ORDER BY rowid LIMIT 1')
    .get(user.id);
  const old = getSession(req);
  if (old) db.prepare('DELETE FROM sessions WHERE token_hash=?').run(old.token_hash);
  createSession(req, res, user.id, member.workspace_id);
  res.json({ ok: true });
});
app.post('/api/auth/logout', required, (req, res) => {
  db.prepare('DELETE FROM sessions WHERE token_hash=?').run(req.session.token_hash);
  res.clearCookie(cookieName, { path: '/' });
  res.json({ ok: true });
});
app.patch('/api/profile', required, (req, res) => {
  const name = text(req.body.name, 40);
  if (!name) throw fail(400, '称呼不能为空。');
  db.prepare('UPDATE users SET name=? WHERE id=?').run(name, req.session.user_id);
  res.json({ ok: true });
});
app.patch('/api/workspace', required, owner, (req, res) => {
  const name = text(req.body.name, 60);
  if (!name) throw fail(400, '空间名称不能为空。');
  db.prepare('UPDATE workspaces SET name=? WHERE id=?').run(name, req.session.workspace_id);
  res.json({ ok: true });
});
app.post('/api/workspace/switch', required, (req, res) => {
  const member = db
    .prepare('SELECT * FROM members WHERE user_id=? AND workspace_id=?')
    .get(req.session.user_id, text(req.body.id));
  if (!member) throw fail(403, '你还没有加入此空间。');
  db.prepare('UPDATE sessions SET workspace_id=? WHERE token_hash=?').run(
    member.workspace_id,
    req.session.token_hash,
  );
  res.json({ ok: true });
});
app.get('/api/members', required, (req, res) =>
  res.json(
    db
      .prepare(
        `SELECT u.id, u.name, u.email, m.role FROM members m JOIN users u ON u.id=m.user_id WHERE m.workspace_id=?`,
      )
      .all(req.session.workspace_id),
  ),
);
app.post('/api/invites', required, owner, (req, res) => {
  if (req.session.guest) throw fail(403, '注册账号后即可邀请团队成员。');
  const role = req.body.role === 'viewer' ? 'viewer' : 'editor';
  const token = randomBytes(24).toString('hex');
  const expires = Date.now() + 7 * 86400000;
  db.prepare('INSERT INTO invites VALUES (?, ?, ?, ?, 0)').run(
    hash(token),
    req.session.workspace_id,
    role,
    expires,
  );
  res.json({ token, expires_at: expires, role });
});
app.get('/api/invites/:token', required, (req, res) => {
  const invite = db
    .prepare(
      `SELECT i.role, w.name FROM invites i JOIN workspaces w ON w.id=i.workspace_id WHERE i.token_hash=? AND i.expires_at>? AND i.uses<20`,
    )
    .get(hash(req.params.token), Date.now());
  if (!invite) throw fail(404, '邀请链接已失效或已达到使用上限。');
  res.json(invite);
});
app.post('/api/invites/:token/join', required, (req, res) => {
  if (req.session.guest) throw fail(403, '请先注册或登录后加入团队。');
  const invite = db
    .prepare('SELECT * FROM invites WHERE token_hash=? AND expires_at>? AND uses<20')
    .get(hash(req.params.token), Date.now());
  if (!invite) throw fail(404, '邀请链接已失效。');
  db.exec('BEGIN');
  try {
    const result = db
      .prepare('INSERT OR IGNORE INTO members VALUES (?, ?, ?)')
      .run(invite.workspace_id, req.session.user_id, invite.role);
    if (result.changes)
      db.prepare('UPDATE invites SET uses=uses+1 WHERE token_hash=?').run(invite.token_hash);
    db.prepare('UPDATE sessions SET workspace_id=? WHERE token_hash=?').run(
      invite.workspace_id,
      req.session.token_hash,
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  res.json({ ok: true });
});
app.post('/api/notebooks', required, editor, (req, res) => {
  const name = text(req.body.name, 50);
  if (!name) throw fail(400, '请为知识库填写名称。');
  if (
    db
      .prepare('SELECT count(*) AS count FROM notebooks WHERE workspace_id=?')
      .get(req.session.workspace_id).count >= 50
  )
    throw fail(400, '最多可以创建 50 个知识库。');
  const book = {
    id: randomUUID(),
    workspace_id: req.session.workspace_id,
    name,
    color: ['green', 'blue', 'amber', 'rose'].includes(req.body.color) ? req.body.color : 'green',
    icon: 'Folder',
    description: text(req.body.description, 150),
    created_at: Date.now(),
  };
  db.prepare('INSERT INTO notebooks VALUES (?, ?, ?, ?, ?, ?, ?)').run(...Object.values(book));
  res.status(201).json(book);
});
app.patch('/api/notebooks/:id', required, editor, (req, res) => {
  const name = text(req.body.name, 50);
  if (!name) throw fail(400, '知识库名称不能为空。');
  const result = db
    .prepare('UPDATE notebooks SET name=?, description=? WHERE id=? AND workspace_id=?')
    .run(name, text(req.body.description, 150), req.params.id, req.session.workspace_id);
  if (!result.changes) throw fail(404, '知识库不存在。');
  res.json({ ok: true });
});
app.delete('/api/notebooks/:id', required, editor, (req, res) => {
  const result = db
    .prepare('DELETE FROM notebooks WHERE id=? AND workspace_id=?')
    .run(req.params.id, req.session.workspace_id);
  if (!result.changes) throw fail(404, '知识库不存在。');
  res.json({ ok: true });
});
app.post('/api/notes', required, editor, (req, res) => {
  const count = db
    .prepare('SELECT count(*) AS count FROM notes WHERE workspace_id=?')
    .get(req.session.workspace_id).count;
  if (count >= (req.session.guest ? 100 : 2000))
    throw fail(400, '空间笔记数量已达到上限，请整理回收站。');
  const bookId = req.body.notebook_id || null;
  if (
    bookId &&
    !db
      .prepare('SELECT id FROM notebooks WHERE id=? AND workspace_id=?')
      .get(bookId, req.session.workspace_id)
  )
    throw fail(400, '请选择有效的知识库。');
  const id = randomUUID(),
    now = Date.now();
  db.prepare(
    `INSERT INTO notes (id, workspace_id, notebook_id, title, content, icon, tags, created_by, updated_by, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    req.session.workspace_id,
    bookId,
    text(req.body.title, 200),
    cleanContent(req.body.content),
    text(req.body.icon || 'FileText', 30),
    JSON.stringify(
      Array.isArray(req.body.tags) ? req.body.tags.map((x) => text(x, 24)).slice(0, 10) : [],
    ),
    req.session.user_id,
    req.session.user_id,
    now,
    now,
  );
  res
    .status(201)
    .json(
      pack({ ...db.prepare('SELECT * FROM notes WHERE id=?').get(id), author: req.session.name }),
    );
});
app.put('/api/notes/:id', required, editor, (req, res) => {
  const note = noteById(req);
  if (note.deleted_at) throw fail(400, '请先从回收站恢复笔记。');
  if (Number(req.body.version) !== note.version)
    throw fail(409, '这篇笔记已在其他窗口更新。请复制当前内容，再重新打开笔记。');
  const body = req.body;
  const bookId = body.notebook_id === undefined ? note.notebook_id : body.notebook_id || null;
  if (
    bookId &&
    !db
      .prepare('SELECT id FROM notebooks WHERE id=? AND workspace_id=?')
      .get(bookId, req.session.workspace_id)
  )
    throw fail(400, '知识库不存在。');
  const title = body.title === undefined ? note.title : text(body.title, 200);
  const content = body.content === undefined ? note.content : cleanContent(body.content);
  const tags =
    body.tags === undefined
      ? note.tags
      : JSON.stringify(
          (Array.isArray(body.tags) ? body.tags : [])
            .map((x) => text(x, 24))
            .filter(Boolean)
            .slice(0, 10),
        );
  db.exec('BEGIN');
  try {
    if (title !== note.title || content !== note.content) {
      db.prepare('INSERT INTO revisions VALUES (?, ?, ?, ?, ?, ?)').run(
        randomUUID(),
        note.id,
        note.title,
        note.content,
        note.version,
        note.updated_at,
      );
      db.prepare(
        'DELETE FROM revisions WHERE note_id=? AND id NOT IN (SELECT id FROM revisions WHERE note_id=? ORDER BY version DESC LIMIT 20)',
      ).run(note.id, note.id);
    }
    db.prepare(
      `UPDATE notes SET title=?, content=?, notebook_id=?, tags=?, pinned=?, icon=?, updated_by=?, updated_at=?, version=version+1 WHERE id=?`,
    ).run(
      title,
      content,
      bookId,
      tags,
      body.pinned === undefined ? note.pinned : Number(Boolean(body.pinned)),
      text(body.icon || note.icon, 30),
      req.session.user_id,
      Date.now(),
      note.id,
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  res.json(
    pack({
      ...db.prepare('SELECT * FROM notes WHERE id=?').get(note.id),
      author: req.session.name,
    }),
  );
});
app.delete('/api/notes/:id', required, editor, (req, res) => {
  const note = noteById(req);
  if (req.query.permanent === 'true') {
    if (!note.deleted_at) throw fail(400, '请先把笔记移入回收站。');
    db.prepare('DELETE FROM notes WHERE id=?').run(note.id);
  } else
    db.prepare('UPDATE notes SET deleted_at=?, version=version+1 WHERE id=?').run(
      Date.now(),
      note.id,
    );
  res.json({ ok: true });
});
app.post('/api/notes/:id/restore', required, editor, (req, res) => {
  const note = noteById(req);
  db.prepare('UPDATE notes SET deleted_at=NULL, version=version+1 WHERE id=?').run(note.id);
  res.json({ ok: true });
});
app.get('/api/notes/:id/revisions', required, (req, res) => {
  const note = noteById(req);
  res.json(
    db.prepare('SELECT * FROM revisions WHERE note_id=? ORDER BY version DESC').all(note.id),
  );
});
app.get('/api/export', required, (req, res) => {
  res.set('Content-Disposition', 'attachment; filename="yejian-workspace.json"');
  const data = payload(req.session);
  res.json({
    format: 'yejian-v1',
    exported_at: new Date().toISOString(),
    workspace: data.workspace.name,
    notebooks: data.notebooks,
    notes: data.notes,
  });
});

app.use('/api', (_req, res) => res.status(404).json({ error: '接口不存在。' }));
app.use(express.static(path.join(root, 'dist'), { maxAge: '1h', index: false }));
app.get('/{*path}', (_req, res) => res.sendFile(path.join(root, 'dist/index.html')));
app.use((err, _req, res, _next) => {
  if (!err.status || err.status >= 500)
    console.error('Request failed:', err.name, err.code || 'internal');
  res
    .status(err.status || 500)
    .json({ error: err.status ? err.message : '服务暂时出现问题，请稍后重试。' });
});
const port = Number(process.env.PORT || 4310);
const server = app.listen(port, '0.0.0.0', () => console.log(`Yejian listening on port ${port}`));
const cleanup = setInterval(() => {
  db.prepare('DELETE FROM sessions WHERE expires_at<?').run(Date.now());
  db.prepare('DELETE FROM invites WHERE expires_at<?').run(Date.now());
}, 3600000).unref();
for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, () => {
    clearInterval(cleanup);
    server.close(() => {
      db.close();
      process.exit(0);
    });
  });
