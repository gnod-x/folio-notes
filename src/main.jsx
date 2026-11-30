import React, { useEffect, useRef, useState, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import {
  ArrowDownWideNarrow,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bold,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  Check,
  ChevronRight,
  ChevronsUpDown,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  CloudOff,
  CloudUpload,
  Code2,
  Compass,
  Copy,
  CornerDownLeft,
  Download,
  Ellipsis,
  Feather,
  FilePlus2,
  FileText,
  Files,
  Flag,
  Folder,
  FolderOpen,
  FolderPlus,
  Hash,
  Heading2,
  History,
  House,
  Inbox,
  Italic,
  Layers,
  LayoutGrid,
  LayoutTemplate,
  Leaf,
  Lightbulb,
  Link2,
  List,
  ListOrdered,
  ListTodo,
  LogOut,
  Menu,
  MessagesSquare,
  Minus,
  NotebookPen,
  PanelLeft,
  PanelsTopLeft,
  Pin,
  Plus,
  Quote,
  Recycle,
  Redo2,
  RotateCcw,
  Search,
  SearchX,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sprout,
  Strikethrough,
  Tags,
  Target,
  Trash2,
  Undo2,
  UserRoundPlus,
  Users,
  UsersRound,
} from 'lucide-react';

const iconMap = {
  ArrowDownWideNarrow,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bold,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  Check,
  ChevronRight,
  ChevronsUpDown,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  CloudOff,
  CloudUpload,
  Code2,
  Compass,
  Copy,
  CornerDownLeft,
  Download,
  Ellipsis,
  Feather,
  FilePlus2,
  FileText,
  Files,
  Flag,
  Folder,
  FolderOpen,
  FolderPlus,
  Hash,
  Heading2,
  History,
  House,
  Inbox,
  Italic,
  Layers,
  LayoutGrid,
  LayoutTemplate,
  Leaf,
  Lightbulb,
  Link2,
  List,
  ListOrdered,
  ListTodo,
  LogOut,
  Menu,
  MessagesSquare,
  Minus,
  NotebookPen,
  PanelLeft,
  PanelsTopLeft,
  Pin,
  Plus,
  Quote,
  Recycle,
  Redo2,
  RotateCcw,
  Search,
  SearchX,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sprout,
  Strikethrough,
  Tags,
  Target,
  Trash2,
  Undo2,
  UserRoundPlus,
  Users,
  UsersRound,
};
import './styles.css';

function Icon({ name, size = 18, ...props }) {
  const Component = iconMap[name] || FileText;
  return <Component size={size} strokeWidth={1.7} aria-hidden="true" {...props} />;
}
async function api(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    ...options,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const data = await response.json();
  if (!response.ok)
    throw Object.assign(new Error(data.error || '操作失败，请重试。'), { status: response.status });
  return data;
}
const plain = (html = '') => {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return doc.body.textContent || '';
};
const relative = (time) => {
  const minutes = Math.max(0, Math.floor((Date.now() - time) / 60000));
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes} 分钟前`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} 小时前`;
  if (minutes < 2880) return '昨天';
  return new Date(time).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
};
const templates = [
  {
    id: 'blank',
    name: '空白笔记',
    description: '从一个想法开始，自由书写。',
    icon: 'FilePlus2',
    color: 'green',
    title: '',
    content: '<p></p>',
  },
  {
    id: 'meeting',
    name: '会议纪要',
    description: '整理讨论、关键共识与下一步行动。',
    icon: 'MessagesSquare',
    color: 'blue',
    title: '会议纪要',
    content:
      '<h2>会议主题</h2><p>这次会议要解决什么问题？</p><h2>参与人员</h2><p></p><h2>讨论与共识</h2><ul><li><p></p></li></ul><h2>下一步行动</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><div><p>记录一项具体行动</p></div></li></ul>',
  },
  {
    id: 'project',
    name: '项目计划',
    description: '明确目标，让每一个里程碑更清晰。',
    icon: 'Flag',
    color: 'amber',
    title: '项目计划',
    content:
      '<h2>项目背景</h2><p>我们为什么要做这个项目？</p><h2>目标与范围</h2><ul><li><p></p></li></ul><h2>关键里程碑</h2><ol><li><p>第一阶段：问题梳理</p></li><li><p>第二阶段：方案验证</p></li><li><p>第三阶段：交付与复盘</p></li></ol><h2>风险与依赖</h2><p></p>',
  },
  {
    id: 'reading',
    name: '阅读笔记',
    description: '记录关键观点，留下自己的思考。',
    icon: 'BookOpen',
    color: 'rose',
    title: '阅读笔记',
    content:
      '<h2>阅读内容</h2><p>记录书籍、文章或内容来源。</p><h2>值得记住的观点</h2><blockquote><p>在这里摘录一句话。</p></blockquote><h2>我的理解</h2><p></p><h2>可以实践的事</h2><ul><li><p></p></li></ul>',
  },
  {
    id: 'review',
    name: '每周复盘',
    description: '回看本周的收获，准备下一步。',
    icon: 'CalendarCheck',
    color: 'green',
    title: '每周复盘',
    content:
      '<h2>本周完成</h2><ul><li><p></p></li></ul><h2>收获与思考</h2><p></p><h2>遇到的阻碍</h2><p></p><h2>下周重点</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><div><p>最重要的一件事</p></div></li></ul>',
  },
  {
    id: 'idea',
    name: '灵感收集',
    description: '捕捉一闪而过的想法，之后再展开。',
    icon: 'Lightbulb',
    color: 'amber',
    title: '一个新想法',
    content: '<h2>刚刚想到</h2><p></p><h2>为什么值得尝试</h2><p></p><h2>从哪里开始</h2><p></p>',
  },
];

function Modal({ title, subtitle, children, close, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const before = document.activeElement;
    const node = ref.current;
    const focusables = () =>
      [...node.querySelectorAll('button, input, select, textarea, a[href], [tabindex="0"]')].filter(
        (el) => !el.disabled,
      );
    const initial = node.querySelector('[data-autofocus]') || focusables()[0];
    initial?.focus();
    const handler = (event) => {
      if (event.key === 'Escape') close();
      if (event.key === 'Tab') {
        const items = focusables();
        const first = items[0],
          last = items.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener('keydown', handler);
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handler);
      document.body.style.overflow = oldOverflow;
      before?.focus?.();
    };
  }, []);
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && close()}
    >
      <section
        className={`modal ${wide ? 'modal-wide' : ''}`}
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <button className="icon-button modal-close" aria-label="关闭弹窗" onClick={close}>
          <Icon name="X" />
        </button>
        <header className="modal-heading">
          <div className="modal-symbol">
            <Icon name="BookOpen" size={23} />
          </div>
          <h2 id="modal-title">{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </header>
        {children}
      </section>
    </div>
  );
}

function NoteEditor({
  note,
  notebooks,
  readonly,
  onSaved,
  onClose,
  onDelete,
  toast,
  registerFlush,
}) {
  const [title, setTitle] = useState(note.title);
  const [tags, setTags] = useState(note.tags.join(', '));
  const [bookId, setBookId] = useState(note.notebook_id || '');
  const [pinned, setPinned] = useState(note.pinned);
  const [status, setStatus] = useState('saved');
  const [error, setError] = useState('');
  const [history, setHistory] = useState(null);
  const [menu, setMenu] = useState(false);
  const [wordCount, setWordCount] = useState(plain(note.content).length);
  const version = useRef(note.version);
  const fields = useRef({
    title: note.title,
    tags: note.tags,
    notebook_id: note.notebook_id,
    pinned: note.pinned,
    content: note.content,
  });
  const dirty = useRef(false),
    saving = useRef(false),
    timer = useRef(null),
    blocked = useRef(false);
  const [, setToolbarVersion] = useState(0);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: { openOnClick: false, autolink: true } }),
      Placeholder.configure({ placeholder: '写下你的想法，或从一个标题开始…' }),
      TaskList,
      TaskItem.configure({ nested: true }),
    ],
    content: note.content,
    editable: !readonly,
    editorProps: {
      attributes: {
        class: 'prose-editor',
        'aria-label': '笔记正文',
        role: 'textbox',
        'aria-multiline': 'true',
      },
    },
    onUpdate: ({ editor: current }) => {
      setWordCount(current.getText().length);
      mark({ content: current.getHTML() });
    },
    onSelectionUpdate: () => setToolbarVersion((v) => v + 1),
    onTransaction: () => setToolbarVersion((v) => v + 1),
  });
  const save = useCallback(async () => {
    clearTimeout(timer.current);
    if (readonly || !dirty.current || saving.current || blocked.current) return !dirty.current;
    saving.current = true;
    dirty.current = false;
    setStatus('saving');
    try {
      const saved = await api(`/notes/${note.id}`, {
        method: 'PUT',
        body: { ...fields.current, version: version.current },
      });
      version.current = saved.version;
      onSaved(saved);
      setError('');
      setStatus(dirty.current ? 'pending' : 'saved');
      return !dirty.current;
    } catch (err) {
      dirty.current = true;
      blocked.current = err.status === 409;
      setStatus('error');
      setError(err.message);
      return false;
    } finally {
      saving.current = false;
      if (dirty.current && !blocked.current) timer.current = setTimeout(save, 2500);
    }
  }, [note.id, readonly]);
  useEffect(() => {
    registerFlush(save);
    return () => registerFlush(null);
  }, [save]);
  function mark(values) {
    fields.current = { ...fields.current, ...values };
    dirty.current = true;
    setStatus('pending');
    clearTimeout(timer.current);
    timer.current = setTimeout(save, 650);
  }
  useEffect(() => {
    const unload = (event) => {
      if (dirty.current || saving.current) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    const keyboard = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 's') {
        event.preventDefault();
        save();
      }
    };
    window.addEventListener('beforeunload', unload);
    window.addEventListener('keydown', keyboard);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener('beforeunload', unload);
      window.removeEventListener('keydown', keyboard);
    };
  }, [save]);
  async function closeEditor() {
    if (saving.current) {
      toast('正在保存，请稍等片刻。');
      return;
    }
    const ok = await save();
    if (ok && !dirty.current && !saving.current) onClose();
    else toast('内容尚未保存，请先重试保存或导出笔记。');
  }
  function download() {
    const body = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>${title.replace(/[<>]/g, '')}</title><body><h1>${title.replace(/[<>]/g, '')}</h1>${fields.current.content}</body></html>`;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([body], { type: 'text/html' }));
    link.download = `${title || '未命名笔记'}.html`;
    link.click();
    URL.revokeObjectURL(link.href);
    toast('笔记已导出为 HTML。');
  }
  async function showHistory() {
    try {
      setHistory(await api(`/notes/${note.id}/revisions`));
      setMenu(false);
    } catch (err) {
      toast(err.message);
    }
  }
  const tool = (name, label, command, active = false) => (
    <button
      key={label}
      type="button"
      className={`toolbar-button ${active ? 'is-active' : ''}`}
      aria-label={label}
      title={label}
      aria-pressed={active}
      onClick={command}
      disabled={readonly}
    >
      <Icon name={name} size={18} />
    </button>
  );
  return (
    <div className="editor-page">
      <div className="editor-topbar">
        <button className="back-button" onClick={closeEditor}>
          <Icon name="ArrowLeft" />
          <span>返回笔记</span>
        </button>
        <div className="editor-actions">
          <span className={`save-state ${status}`} role="status">
            <Icon
              name={
                status === 'error' ? 'CloudOff' : status === 'saved' ? 'CloudCheck' : 'CloudUpload'
              }
              size={16}
            />
            <span>
              {readonly
                ? '只读笔记'
                : {
                    saved: '所有更改已保存',
                    saving: '正在保存…',
                    pending: '等待保存…',
                    error: '保存失败',
                  }[status]}
            </span>
          </span>
          <button
            className={`icon-button ${pinned ? 'is-pinned' : ''}`}
            aria-label={pinned ? '取消置顶' : '置顶笔记'}
            disabled={readonly}
            onClick={() => {
              setPinned(!pinned);
              mark({ pinned: !pinned });
            }}
          >
            <Icon name="Pin" />
          </button>
          <div className="dropdown-wrap">
            <button
              className="icon-button"
              aria-label="笔记操作"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              <Icon name="Ellipsis" />
            </button>
            {menu && (
              <div className="dropdown-menu">
                <button onClick={download}>
                  <Icon name="Download" />
                  导出笔记
                </button>
                <button onClick={showHistory}>
                  <Icon name="History" />
                  版本历史
                </button>
                {!readonly && (
                  <button
                    className="danger"
                    onClick={async () => {
                      if (await save()) onDelete(note);
                    }}
                  >
                    <Icon name="Trash2" />
                    移入回收站
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      {error && (
        <div className="editor-error" role="alert">
          {error}
          <button onClick={save} disabled={blocked.current}>
            重试保存
          </button>
          <button onClick={download}>导出当前内容</button>
        </div>
      )}
      <div className="editor-paper">
        <div className="document-icon">
          <Icon name={note.icon} size={36} />
        </div>
        <input
          className="document-title"
          aria-label="笔记标题"
          placeholder="未命名笔记"
          value={title}
          maxLength={200}
          readOnly={readonly}
          onChange={(event) => {
            setTitle(event.target.value);
            mark({ title: event.target.value });
          }}
        />
        <div className="document-properties">
          <label>
            <Icon name="Folder" size={16} />
            <span>知识库</span>
            <select
              aria-label="所属知识库"
              value={bookId}
              disabled={readonly}
              onChange={(event) => {
                setBookId(event.target.value);
                mark({ notebook_id: event.target.value || null });
              }}
            >
              <option value="">未分类</option>
              {notebooks.map((book) => (
                <option key={book.id} value={book.id}>
                  {book.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <Icon name="Tags" size={16} />
            <span>标签</span>
            <input
              aria-label="笔记标签"
              placeholder="添加标签，用逗号分隔"
              value={tags}
              readOnly={readonly}
              onChange={(event) => {
                setTags(event.target.value);
                mark({
                  tags: event.target.value
                    .split(/[,，]/)
                    .map((v) => v.trim())
                    .filter(Boolean),
                });
              }}
            />
          </label>
        </div>
        <div className="editor-toolbar" role="toolbar" aria-label="文本格式">
          {tool('Undo2', '撤销', () => editor?.chain().focus().undo().run())}
          {tool('Redo2', '重做', () => editor?.chain().focus().redo().run())}
          <span className="toolbar-divider" />
          {tool(
            'Heading2',
            '二级标题',
            () => editor?.chain().focus().toggleHeading({ level: 2 }).run(),
            editor?.isActive('heading', { level: 2 }),
          )}
          {tool(
            'Bold',
            '粗体',
            () => editor?.chain().focus().toggleBold().run(),
            editor?.isActive('bold'),
          )}
          {tool(
            'Italic',
            '斜体',
            () => editor?.chain().focus().toggleItalic().run(),
            editor?.isActive('italic'),
          )}
          {tool(
            'Strikethrough',
            '删除线',
            () => editor?.chain().focus().toggleStrike().run(),
            editor?.isActive('strike'),
          )}
          <span className="toolbar-divider" />
          {tool(
            'List',
            '无序列表',
            () => editor?.chain().focus().toggleBulletList().run(),
            editor?.isActive('bulletList'),
          )}
          {tool(
            'ListOrdered',
            '有序列表',
            () => editor?.chain().focus().toggleOrderedList().run(),
            editor?.isActive('orderedList'),
          )}
          {tool(
            'ListTodo',
            '待办清单',
            () => editor?.chain().focus().toggleTaskList().run(),
            editor?.isActive('taskList'),
          )}
          {tool(
            'Quote',
            '引用',
            () => editor?.chain().focus().toggleBlockquote().run(),
            editor?.isActive('blockquote'),
          )}
          {tool(
            'Code2',
            '代码块',
            () => editor?.chain().focus().toggleCodeBlock().run(),
            editor?.isActive('codeBlock'),
          )}
          {tool('Minus', '分隔线', () => editor?.chain().focus().setHorizontalRule().run())}
        </div>
        <EditorContent editor={editor} />
        <footer className="document-footer">
          <span>{wordCount.toLocaleString()} 字</span>
          <span>编辑于 {relative(note.updated_at)}</span>
          <span>页间 · 每一份思考都有迹可循</span>
        </footer>
      </div>
      {history && (
        <Modal
          title="版本历史"
          subtitle="保留最近 20 个内容版本。恢复后将自动保存为新版本。"
          close={() => setHistory(null)}
          wide
        >
          <div className="revision-list">
            {history.length === 0 ? (
              <div className="empty-mini">还没有历史版本。编辑笔记后，先前的内容会保留在这里。</div>
            ) : (
              history.map((revision) => (
                <div className="revision" key={revision.id}>
                  <div>
                    <strong>{revision.title || '未命名笔记'}</strong>
                    <span>
                      版本 {revision.version} ·{' '}
                      {new Date(revision.created_at).toLocaleString('zh-CN')}
                    </span>
                    <p>{plain(revision.content).slice(0, 100)}</p>
                  </div>
                  <button
                    className="button secondary"
                    disabled={readonly}
                    onClick={() => {
                      setTitle(revision.title);
                      editor?.commands.setContent(revision.content);
                      mark({ title: revision.title, content: revision.content });
                      setHistory(null);
                    }}
                  >
                    恢复此版本
                  </button>
                </div>
              ))
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

function App() {
  const [data, setData] = useState(null),
    [loadError, setLoadError] = useState('');
  const [page, setPage] = useState('home'),
    [activeNote, setActiveNote] = useState(null);
  const [modal, setModal] = useState(null),
    [toastText, setToastText] = useState('');
  const [compact, setCompact] = useState(window.innerWidth <= 900);
  const [mobileOpen, setMobileOpen] = useState(false),
    [view, setView] = useState(localStorage.getItem('yejian-view') || 'list');
  const [sort, setSort] = useState('updated'),
    [query, setQuery] = useState('');
  const [workspaceMenu, setWorkspaceMenu] = useState(false),
    [busy, setBusy] = useState(false);
  const toastTimer = useRef(null);
  const flushEditor = useRef(null);
  function toast(message) {
    setToastText(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastText(''), 3600);
  }
  async function refresh() {
    try {
      const fresh = await api('/bootstrap');
      setData(fresh);
      setLoadError('');
      return fresh;
    } catch (err) {
      setLoadError(err.message);
      throw err;
    }
  }
  useEffect(() => {
    const media = window.matchMedia('(max-width: 900px)');
    const resize = () => {
      setCompact(media.matches);
      if (!media.matches) setMobileOpen(false);
    };
    media.addEventListener('change', resize);
    return () => media.removeEventListener('change', resize);
  }, []);
  useEffect(() => {
    refresh()
      .then(() => {
        const token = new URLSearchParams(location.search).get('invite');
        if (token) setModal({ type: 'join', token });
      })
      .catch(() => {});
    const shortcuts = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setModal({ type: 'search' });
      }
    };
    window.addEventListener('keydown', shortcuts);
    return () => window.removeEventListener('keydown', shortcuts);
  }, []);
  async function flushActiveNote() {
    if (activeNote && flushEditor.current && !(await flushEditor.current())) {
      toast('请等待笔记保存完成；保存失败时可先导出内容。');
      return false;
    }
    return true;
  }
  async function navigate(next) {
    if (!(await flushActiveNote())) return;
    setActiveNote(null);
    setPage(next);
    setQuery('');
    setMobileOpen(false);
    setWorkspaceMenu(false);
  }
  async function openNote(note) {
    if (!(await flushActiveNote())) return;
    setActiveNote(note);
    setModal(null);
    setMobileOpen(false);
  }
  async function createNote(template = templates[0], notebookId) {
    if (busy || !(await flushActiveNote())) return;
    setBusy(true);
    try {
      const note = await api('/notes', {
        method: 'POST',
        body: {
          title: template.title,
          content: template.content,
          icon: template.icon,
          notebook_id: notebookId || (page.startsWith('book:') ? page.slice(5) : null),
        },
      });
      setData((current) => ({ ...current, notes: [note, ...current.notes] }));
      setModal(null);
      setActiveNote(note);
      setMobileOpen(false);
    } catch (err) {
      toast(err.message);
    } finally {
      setBusy(false);
    }
  }
  function savedNote(note) {
    setData((current) => ({
      ...current,
      notes: current.notes.map((n) => (n.id === note.id ? note : n)),
    }));
  }
  async function deleteNote(note, permanent = false) {
    try {
      await api(`/notes/${note.id}${permanent ? '?permanent=true' : ''}`, { method: 'DELETE' });
      setActiveNote(null);
      setModal(null);
      await refresh();
      toast(permanent ? '笔记已永久删除。' : '笔记已移入回收站，可随时恢复。');
    } catch (err) {
      toast(err.message);
    }
  }
  async function restoreNote(note) {
    try {
      await api(`/notes/${note.id}/restore`, { method: 'POST' });
      await refresh();
      toast('笔记已恢复。');
    } catch (err) {
      toast(err.message);
    }
  }
  async function togglePin(note) {
    try {
      savedNote(
        await api(`/notes/${note.id}`, {
          method: 'PUT',
          body: { pinned: !note.pinned, version: note.version },
        }),
      );
    } catch (err) {
      toast(err.message);
    }
  }
  if (!data)
    return (
      <div className="loading-screen">
        <img src="/favicon.svg" alt="页间" width="48" height="48" />
        <h1>页间</h1>
        {loadError ? (
          <>
            <p role="alert">{loadError}</p>
            <button className="button primary" onClick={() => refresh().catch(() => {})}>
              重新连接
            </button>
          </>
        ) : (
          <p>正在打开你的工作空间…</p>
        )}
      </div>
    );
  const notes = data.notes.filter((note) => !note.deleted_at);
  const readonly = data.workspace.role === 'viewer';
  const allTags = [...new Set(notes.flatMap((note) => note.tags))].filter((tag) => tag !== '置顶');
  const currentBook = page.startsWith('book:')
    ? data.notebooks.find((book) => book.id === page.slice(5))
    : null;
  const titles = {
    home: '我的工作台',
    all: '全部笔记',
    favorites: '已置顶',
    trash: '回收站',
    templates: '模板中心',
  };
  const pageTitle =
    currentBook?.name ||
    (page.startsWith('tag:') ? `标签 · ${page.slice(4)}` : titles[page]) ||
    '全部笔记';
  let filtered = (page === 'trash' ? data.notes.filter((note) => note.deleted_at) : notes)
    .filter((note) => {
      if (page === 'favorites' && !note.pinned) return false;
      if (currentBook && note.notebook_id !== currentBook.id) return false;
      if (page.startsWith('tag:') && !note.tags.includes(page.slice(4))) return false;
      const search = query.trim().toLowerCase();
      return (
        !search ||
        `${note.title} ${plain(note.content)} ${note.tags.join(' ')}`.toLowerCase().includes(search)
      );
    })
    .sort((a, b) =>
      sort === 'title'
        ? a.title.localeCompare(b.title, 'zh-CN')
        : sort === 'created'
          ? b.created_at - a.created_at
          : b.updated_at - a.updated_at,
    );
  function navItem(id, icon, label, count) {
    return (
      <button
        key={id}
        className={`nav-item ${page === id ? 'active' : ''}`}
        onClick={() => navigate(id)}
        aria-current={page === id ? 'page' : undefined}
      >
        <Icon name={icon} />
        <span>{label}</span>
        {count !== undefined && <span className="nav-count">{count}</span>}
      </button>
    );
  }
  function noteCard(note, index, pinnedCard = false) {
    const book = data.notebooks.find((item) => item.id === note.notebook_id);
    return (
      <article className={`note-card ${note.cover ? 'note-card-cover' : ''}`} key={note.id}>
        {note.cover && (
          <div className="note-cover" aria-hidden="true">
            <img src="/cover.jpg" alt="" />
            <span className="cover-leaf">
              <Icon name="Leaf" size={25} />
            </span>
          </div>
        )}
        <div className="note-card-body">
          <div className="note-card-top">
            <span className={`note-symbol ${book?.color || 'green'}`}>
              <Icon name={note.icon} size={20} />
            </span>
            <button
              className={`icon-button pin-control ${note.pinned ? 'is-pinned' : ''}`}
              onClick={() => togglePin(note)}
              aria-label={note.pinned ? `取消置顶：${note.title}` : `置顶：${note.title}`}
              disabled={readonly}
            >
              <Icon name="Pin" size={15} />
            </button>
          </div>
          <h3>
            <button className="stretched-button" onClick={() => openNote(note)}>
              {note.title || '未命名笔记'}
            </button>
          </h3>
          <p className="note-excerpt">
            {plain(note.content)
              .replace(/从一页笔记开始/, '')
              .slice(0, 110) || '一页空白，等你写下新的想法。'}
          </p>
          <div className="note-tags">
            {note.tags
              .filter((tag) => tag !== '置顶')
              .slice(0, 2)
              .map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
          </div>
          <div className="note-card-footer">
            <span>
              <span className="tiny-avatar">{note.author?.slice(0, 1)}</span>
              {note.author}
            </span>
            <span>{relative(note.updated_at)}</span>
          </div>
        </div>
      </article>
    );
  }
  return (
    <div className="app-shell">
      {mobileOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="关闭导航"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside
        className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}
        aria-label="主导航"
        inert={compact && !mobileOpen ? true : undefined}
        aria-hidden={compact && !mobileOpen ? true : undefined}
      >
        <button className="brand" onClick={() => navigate('home')} aria-label="页间首页">
          <img src="/favicon.svg" alt="" width="32" height="32" />
          <span>
            页间<span className="brand-en">yejian</span>
          </span>
          <span className="brand-beta">团队版</span>
        </button>
        <div className="workspace-picker-wrap">
          <button
            className="workspace-picker"
            aria-expanded={workspaceMenu}
            onClick={() => setWorkspaceMenu(!workspaceMenu)}
          >
            <span className="workspace-avatar">{data.workspace.name.slice(0, 1)}</span>
            <span className="workspace-picker-name">
              <strong>{data.workspace.name}</strong>
              <span>{data.user.guest ? '独立演示空间' : '团队知识空间'}</span>
            </span>
            <Icon name="ChevronsUpDown" size={15} />
          </button>
          {workspaceMenu && (
            <div className="dropdown-menu workspace-dropdown">
              {data.workspaces.map((space) => (
                <button
                  key={space.id}
                  onClick={async () => {
                    if (!(await flushActiveNote())) return;
                    setActiveNote(null);
                    try {
                      await api('/workspace/switch', { method: 'POST', body: { id: space.id } });
                      await refresh();
                      navigate('home');
                    } catch (err) {
                      toast(err.message);
                    }
                  }}
                >
                  <Icon name="PanelsTopLeft" />
                  <span>{space.name}</span>
                  {space.id === data.workspace.id && <Icon name="Check" size={15} />}
                </button>
              ))}
              <button
                onClick={() => {
                  setModal({ type: 'settings' });
                  setWorkspaceMenu(false);
                }}
              >
                <Icon name="Settings2" />
                空间设置
              </button>
            </div>
          )}
        </div>
        <div className="sidebar-middle">
          <button className="sidebar-search" onClick={() => setModal({ type: 'search' })}>
            <Icon name="Search" size={17} />
            <span>搜索笔记</span>
            <kbd>⌘ K</kbd>
          </button>
          <nav className="primary-navigation">
            {navItem('home', 'House', '我的工作台')}
            {navItem('all', 'Files', '全部笔记', notes.length)}
            {navItem('favorites', 'Pin', '已置顶', notes.filter((n) => n.pinned).length)}
            {navItem('templates', 'LayoutTemplate', '模板中心')}
          </nav>
          <div className="sidebar-section-heading">
            <span>知识库</span>
            <button
              className="icon-button"
              aria-label="新建知识库"
              onClick={() => setModal({ type: 'notebook' })}
              disabled={readonly}
            >
              <Icon name="Plus" size={16} />
            </button>
          </div>
          <nav className="notebook-navigation">
            {data.notebooks.map((book) => (
              <button
                className={`nav-item ${page === `book:${book.id}` ? 'active' : ''}`}
                key={book.id}
                onClick={() => navigate(`book:${book.id}`)}
              >
                <span className={`book-dot ${book.color}`} />
                <span>{book.name}</span>
                <span className="nav-count">
                  {notes.filter((note) => note.notebook_id === book.id).length}
                </span>
              </button>
            ))}
          </nav>
          <div className="sidebar-section-heading tag-heading">
            <span>常用标签</span>
            <Icon name="Hash" size={14} />
          </div>
          <div className="sidebar-tags">
            {allTags.slice(0, 6).map((tag) => (
              <button
                className={page === `tag:${tag}` ? 'selected' : ''}
                key={tag}
                onClick={() => navigate(`tag:${tag}`)}
              >
                <span>#</span>
                {tag}
              </button>
            ))}
          </div>
        </div>
        <div className="sidebar-bottom">
          <div className="invite-card">
            <span className="invite-icon">
              <Icon name="Sprout" size={25} />
            </span>
            <strong>好的想法，值得一起分享</strong>
            <p>邀请伙伴，共建团队知识库。</p>
            <button onClick={() => setModal({ type: 'team' })}>
              邀请团队成员
              <Icon name="ArrowUpRight" size={15} />
            </button>
          </div>
          <div className="sidebar-utility">
            {navItem('trash', 'Trash2', '回收站')}
            <button
              className="icon-button"
              aria-label="帮助与快捷键"
              onClick={() => setModal({ type: 'help' })}
            >
              <Icon name="CircleHelp" size={18} />
            </button>
          </div>
          <button
            className="profile-button"
            onClick={() => setModal({ type: data.user.guest ? 'auth' : 'settings' })}
          >
            <span className="profile-avatar">{data.user.name.slice(0, 1)}</span>
            <span>
              <strong>{data.user.name}</strong>
              <small>{data.user.guest ? '注册以跨设备保存' : data.user.email}</small>
            </span>
            <Icon name="Settings2" size={17} />
          </button>
        </div>
      </aside>
      <div className="main-shell" inert={compact && mobileOpen ? true : undefined}>
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="icon-button mobile-menu"
              aria-label="打开导航"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
            >
              <Icon name="Menu" />
            </button>
            <Icon name="PanelLeft" size={17} />
            <span>工作空间</span>
            <Icon name="ChevronRight" size={13} />
            <strong>{activeNote ? '笔记' : pageTitle}</strong>
          </div>
          <div className="topbar-right">
            <span className="connection">
              <span />
              云端已连接
            </span>
            <span className="topbar-separator" />
            <button
              className="icon-button"
              aria-label="打开搜索"
              onClick={() => setModal({ type: 'search' })}
            >
              <Icon name="Search" size={18} />
            </button>
            <button
              className="topbar-avatar"
              aria-label="账号设置"
              onClick={() => setModal({ type: data.user.guest ? 'auth' : 'settings' })}
            >
              {data.user.name.slice(0, 1)}
            </button>
          </div>
        </header>
        <main id="main" tabIndex={-1}>
          {activeNote ? (
            <NoteEditor
              key={activeNote.id}
              note={activeNote}
              notebooks={data.notebooks}
              readonly={readonly}
              onSaved={savedNote}
              registerFlush={(fn) => {
                flushEditor.current = fn;
              }}
              onClose={() => {
                setActiveNote(null);
                refresh().catch(() => {});
              }}
              onDelete={deleteNote}
              toast={toast}
            />
          ) : (
            <div className="workspace-content">
              <div className="page-heading">
                <div>
                  <div className="page-eyebrow">
                    {page === 'home' ? (
                      <>
                        <span className="eyebrow-line" />
                        {new Date().toLocaleDateString('zh-CN', {
                          month: 'long',
                          day: 'numeric',
                          weekday: 'long',
                        })}
                      </>
                    ) : (
                      <>
                        <Icon
                          name={
                            page === 'trash' ? 'Trash2' : currentBook ? 'FolderOpen' : 'NotebookPen'
                          }
                          size={15}
                        />
                        你的团队知识空间
                      </>
                    )}
                  </div>
                  <h1>
                    {page === 'home' ? (
                      <>
                        把想法，留在<span>页间。</span>
                      </>
                    ) : (
                      pageTitle
                    )}
                    {page !== 'home' && page !== 'templates' && <sup>{filtered.length}</sup>}
                  </h1>
                  <p>
                    {page === 'home'
                      ? '记录当下的灵感，连接散落的知识。每一次思考，都有新的可能。'
                      : page === 'trash'
                        ? '暂时放下的笔记，也可以随时找回来。'
                        : page === 'templates'
                          ? '给思考一个起点，让记录更有条理。'
                          : currentBook?.description || '让重要的记录，始终触手可及。'}
                  </p>
                </div>
                <div className="heading-actions">
                  {currentBook && !readonly && (
                    <button
                      className="icon-button"
                      aria-label="编辑知识库"
                      onClick={() => setModal({ type: 'notebook', book: currentBook })}
                    >
                      <Icon name="Settings2" />
                    </button>
                  )}
                  {page !== 'trash' && (
                    <button
                      className="button primary"
                      onClick={() => createNote()}
                      disabled={readonly || busy}
                    >
                      <Icon name="Plus" size={18} />
                      新建笔记<span className="button-key">＋</span>
                    </button>
                  )}
                </div>
              </div>
              {page === 'home' && (
                <>
                  <section className="books-section" aria-labelledby="books-heading">
                    <div className="section-heading">
                      <h2 id="books-heading">
                        你的知识库<span>{data.notebooks.length}</span>
                      </h2>
                      <button
                        className="text-button"
                        onClick={() => setModal({ type: 'notebook' })}
                        disabled={readonly}
                      >
                        <Icon name="Plus" size={15} />
                        新建知识库
                      </button>
                    </div>
                    <div className="books-grid">
                      {data.notebooks.map((book) => (
                        <button
                          className={`book-card ${book.color}`}
                          key={book.id}
                          onClick={() => navigate(`book:${book.id}`)}
                        >
                          <div className="book-card-top">
                            <span className="book-card-icon">
                              <Icon name={book.icon} size={24} />
                            </span>
                            <Icon name="ArrowUpRight" size={18} />
                          </div>
                          <h3>{book.name}</h3>
                          <p>{book.description || '为同一个主题，留下每一份思考。'}</p>
                          <div className="book-card-bottom">
                            <span>
                              {notes.filter((n) => n.notebook_id === book.id).length} 篇笔记
                            </span>
                            <span className="book-pages" aria-hidden="true">
                              <i />
                              <i />
                              <i />
                            </span>
                          </div>
                        </button>
                      ))}
                      {data.notebooks.length === 0 && (
                        <button
                          className="new-book-empty"
                          onClick={() => setModal({ type: 'notebook' })}
                          disabled={readonly}
                        >
                          <Icon name="FolderPlus" size={25} />
                          创建第一个知识库
                        </button>
                      )}
                    </div>
                  </section>
                  {notes.some((note) => note.pinned) && (
                    <section className="pinned-section" aria-labelledby="pinned-heading">
                      <div className="section-heading">
                        <h2 id="pinned-heading">
                          <Icon name="Pin" size={17} />
                          继续你的思考
                        </h2>
                        <button className="text-button" onClick={() => navigate('favorites')}>
                          查看全部
                          <Icon name="ArrowRight" size={15} />
                        </button>
                      </div>
                      <div className="notes-grid pinned-grid">
                        {notes
                          .filter((note) => note.pinned)
                          .slice(0, 3)
                          .map((note, index) => noteCard(note, index, true))}
                      </div>
                    </section>
                  )}
                </>
              )}
              {page === 'templates' ? (
                <section className="templates-grid">
                  {templates.map((template) => (
                    <button
                      className="template-card"
                      key={template.id}
                      onClick={() => createNote(template)}
                      disabled={readonly || busy}
                    >
                      <span className={`template-icon ${template.color}`}>
                        <Icon name={template.icon} size={26} />
                      </span>
                      <h2>{template.name}</h2>
                      <p>{template.description}</p>
                      <span className="template-use">
                        使用模板
                        <Icon name="ArrowUpRight" size={16} />
                      </span>
                    </button>
                  ))}
                </section>
              ) : (
                <section className="recent-section" aria-labelledby="recent-heading">
                  <div className="section-heading recent-heading">
                    <div className="recent-tabs">
                      <h2 id="recent-heading">
                        {page === 'home'
                          ? '最近编辑'
                          : page === 'trash'
                            ? '已删除笔记'
                            : '笔记列表'}
                      </h2>
                      <span className="result-count">{filtered.length} 篇笔记</span>
                    </div>
                    <div className="list-controls">
                      <label className="sort-select">
                        <Icon name="ArrowDownWideNarrow" size={15} />
                        <select
                          aria-label="笔记排序"
                          value={sort}
                          onChange={(event) => setSort(event.target.value)}
                        >
                          <option value="updated">最近更新</option>
                          <option value="created">创建时间</option>
                          <option value="title">标题排序</option>
                        </select>
                      </label>
                      <div className="view-toggle" aria-label="视图切换">
                        <button
                          className={view === 'list' ? 'selected' : ''}
                          aria-label="列表视图"
                          aria-pressed={view === 'list'}
                          onClick={() => {
                            setView('list');
                            localStorage.setItem('yejian-view', 'list');
                          }}
                        >
                          <Icon name="List" size={17} />
                        </button>
                        <button
                          className={view === 'grid' ? 'selected' : ''}
                          aria-label="卡片视图"
                          aria-pressed={view === 'grid'}
                          onClick={() => {
                            setView('grid');
                            localStorage.setItem('yejian-view', 'grid');
                          }}
                        >
                          <Icon name="LayoutGrid" size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                  {page !== 'home' && (
                    <label className="filter-search">
                      <Icon name="Search" size={17} />
                      <input
                        aria-label="筛选当前笔记"
                        placeholder="搜索标题、内容或标签…"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                      />
                      {query && (
                        <button
                          className="icon-button"
                          aria-label="清除筛选"
                          onClick={() => setQuery('')}
                        >
                          <Icon name="X" size={15} />
                        </button>
                      )}
                    </label>
                  )}
                  {filtered.length === 0 ? (
                    <div className="empty-state">
                      <span>
                        <Icon
                          name={page === 'trash' ? 'Recycle' : query ? 'SearchX' : 'NotebookPen'}
                          size={32}
                        />
                      </span>
                      <h3>
                        {query
                          ? '还没有找到相关笔记'
                          : page === 'trash'
                            ? '回收站是空的'
                            : page === 'favorites'
                              ? '把重要的笔记置顶'
                              : '这里，等待你的第一个想法'}
                      </h3>
                      <p>
                        {query
                          ? '换一个关键词，或试试标签搜索。'
                          : page === 'trash'
                            ? '移入回收站的笔记会显示在这里。'
                            : page === 'favorites'
                              ? '点击笔记上的图钉，就能在这里快速找到。'
                              : '新建一篇笔记，开始记录。'}
                      </p>
                      {!readonly && !query && !['trash', 'favorites'].includes(page) && (
                        <button className="button secondary" onClick={() => createNote()}>
                          <Icon name="Plus" />
                          新建笔记
                        </button>
                      )}
                    </div>
                  ) : view === 'grid' && page !== 'trash' ? (
                    <div className="notes-grid recent-grid">
                      {filtered.map((note, index) => noteCard(note, index))}
                    </div>
                  ) : (
                    <div className="notes-table">
                      <div className="table-header">
                        <span>笔记名称</span>
                        <span>所属知识库</span>
                        <span>最后编辑</span>
                        <span>更新时间</span>
                        <span />
                      </div>
                      {filtered.slice(0, page === 'home' ? 6 : 2000).map((note) => {
                        const book = data.notebooks.find((item) => item.id === note.notebook_id);
                        return (
                          <div className="note-row" key={note.id}>
                            <button
                              className="note-row-title"
                              onClick={() =>
                                page === 'trash'
                                  ? toast('先恢复笔记，即可继续编辑。')
                                  : openNote(note)
                              }
                            >
                              <span className={`row-icon ${book?.color || 'green'}`}>
                                <Icon name={note.icon} size={18} />
                              </span>
                              <span>{note.title || '未命名笔记'}</span>
                              {note.pinned && <Icon name="Pin" size={12} className="row-pin" />}
                            </button>
                            <span className="table-book">
                              <span className={`book-dot ${book?.color || 'green'}`} />
                              {book?.name || '未分类'}
                            </span>
                            <span className="table-author">
                              <span className="tiny-avatar">{note.author?.slice(0, 1)}</span>
                              {note.author}
                            </span>
                            <span className="table-time">
                              {relative(page === 'trash' ? note.deleted_at : note.updated_at)}
                            </span>
                            <div className="row-actions">
                              {page === 'trash' ? (
                                <>
                                  <button
                                    className="icon-button"
                                    aria-label={`恢复：${note.title}`}
                                    disabled={readonly}
                                    onClick={() => restoreNote(note)}
                                  >
                                    <Icon name="RotateCcw" size={16} />
                                  </button>
                                  <button
                                    className="icon-button danger"
                                    aria-label={`永久删除：${note.title}`}
                                    disabled={readonly}
                                    onClick={() => setModal({ type: 'delete', note })}
                                  >
                                    <Icon name="Trash2" size={16} />
                                  </button>
                                </>
                              ) : (
                                <button
                                  className={`icon-button ${note.pinned ? 'is-pinned' : ''}`}
                                  aria-label={
                                    note.pinned ? `取消置顶：${note.title}` : `置顶：${note.title}`
                                  }
                                  disabled={readonly}
                                  onClick={() => togglePin(note)}
                                >
                                  <Icon name="Pin" size={15} />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {page === 'home' && filtered.length > 6 && (
                    <button className="all-notes-link" onClick={() => navigate('all')}>
                      查看全部 {filtered.length} 篇笔记
                      <Icon name="ArrowRight" size={15} />
                    </button>
                  )}
                </section>
              )}
              <footer className="workspace-footer">
                <span>
                  <Icon name="Leaf" size={14} />
                  为每一份思考，留一页空间。
                </span>
                <span>页间 · 团队笔记</span>
              </footer>
            </div>
          )}
        </main>
      </div>
      {toastText && (
        <div className="toast" role="status">
          <Icon name="CircleCheck" size={18} />
          <span>{toastText}</span>
          <button aria-label="关闭提示" onClick={() => setToastText('')}>
            <Icon name="X" size={15} />
          </button>
        </div>
      )}
      {modal && (
        <AppModal
          modal={modal}
          close={() => setModal(null)}
          setModal={setModal}
          data={data}
          notes={notes}
          toast={toast}
          refresh={refresh}
          createNote={createNote}
          openNote={openNote}
          deleteNote={deleteNote}
          beforeAuth={flushActiveNote}
          accountChanged={() => {
            setActiveNote(null);
            setPage('home');
          }}
        />
      )}
    </div>
  );
}

function AppModal({
  modal,
  close,
  setModal,
  data,
  notes,
  toast,
  refresh,
  createNote,
  openNote,
  deleteNote,
  beforeAuth,
  accountChanged,
}) {
  const [form, setForm] = useState({
    name: modal.type === 'notebook' ? modal.book?.name || '' : data.user.name,
    email: '',
    password: '',
    workspace: data.workspace.name,
    description: modal.book?.description || '',
    color: 'green',
    role: 'editor',
  });
  const [error, setError] = useState(''),
    [pending, setPending] = useState(false),
    [search, setSearch] = useState('');
  const [mode, setMode] = useState('register'),
    [members, setMembers] = useState([]),
    [invite, setInvite] = useState('');
  const [join, setJoin] = useState(null);
  useEffect(() => {
    if (modal.type === 'team')
      api('/members')
        .then(setMembers)
        .catch((err) => setError(err.message));
    if (modal.type === 'join')
      api(`/invites/${modal.token}`)
        .then(setJoin)
        .catch((err) => setError(err.message));
  }, [modal.type]);
  const change = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  async function submit(event) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      if (modal.type === 'auth') {
        if (!(await beforeAuth())) throw new Error('请先保存当前笔记后再登录。');
        await api(`/auth/${mode}`, { method: 'POST', body: form });
        await refresh();
        accountChanged();
        toast(mode === 'register' ? '账号已创建，当前笔记已保留。' : '登录成功。');
        const token = new URLSearchParams(location.search).get('invite');
        if (token) setModal({ type: 'join', token });
        else close();
      } else if (modal.type === 'notebook') {
        await api(`/notebooks${modal.book ? `/${modal.book.id}` : ''}`, {
          method: modal.book ? 'PATCH' : 'POST',
          body: form,
        });
        await refresh();
        toast(modal.book ? '知识库已更新。' : '知识库已创建。');
        close();
      } else if (modal.type === 'settings') {
        await api('/profile', { method: 'PATCH', body: { name: form.name } });
        if (data.workspace.role === 'owner')
          await api('/workspace', { method: 'PATCH', body: { name: form.workspace } });
        await refresh();
        toast('设置已保存。');
        close();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }
  const errorLine = error && (
    <p className="form-error" role="alert">
      <Icon name="CircleAlert" size={16} />
      {error}
    </p>
  );
  if (modal.type === 'search') {
    const found = notes
      .filter((note) =>
        `${note.title} ${plain(note.content)} ${note.tags.join(' ')}`
          .toLowerCase()
          .includes(search.toLowerCase()),
      )
      .slice(0, 12);
    return (
      <Modal title="搜索你的知识" subtitle="搜索笔记标题、正文和标签。" close={close} wide>
        <div className="command-input">
          <Icon name="Search" size={21} />
          <input
            data-autofocus
            aria-label="搜索所有笔记"
            placeholder="在想些什么？试试输入关键词…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <kbd>Esc</kbd>
        </div>
        <div className="search-results">
          <span className="search-label">
            {search ? `找到 ${found.length} 篇笔记` : '最近编辑'}
          </span>
          {found.length === 0 ? (
            <div className="empty-mini">
              <Icon name="SearchX" size={28} />
              <p>没有找到相关笔记，试试其他关键词。</p>
            </div>
          ) : (
            found.map((note) => (
              <button key={note.id} className="search-result" onClick={() => openNote(note)}>
                <span className="search-note-icon">
                  <Icon name={note.icon} size={20} />
                </span>
                <span>
                  <strong>{note.title || '未命名笔记'}</strong>
                  <small>{plain(note.content).slice(0, 65)}</small>
                </span>
                <Icon name="CornerDownLeft" size={15} />
              </button>
            ))
          )}
        </div>
        <div className="command-footer">
          <span>点击结果打开笔记</span>
          <span>⌘ / Ctrl + K 快速搜索</span>
        </div>
      </Modal>
    );
  }
  if (modal.type === 'auth')
    return (
      <Modal
        title={mode === 'register' ? '让每一页，都跟着你' : '回到你的工作空间'}
        subtitle={
          mode === 'register'
            ? '注册后保留当前笔记，随时从其他设备继续。'
            : '使用邮箱和密码继续记录。'
        }
        close={close}
      >
        <div className="auth-tabs">
          <button
            className={mode === 'register' ? 'selected' : ''}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            创建账号
          </button>
          <button
            className={mode === 'login' ? 'selected' : ''}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            登录账号
          </button>
        </div>
        <form className="form-stack" onSubmit={submit}>
          {mode === 'register' && (
            <label>
              你的称呼
              <input
                data-autofocus
                autoComplete="name"
                value={form.name}
                onChange={change('name')}
                maxLength={40}
                required
              />
            </label>
          )}
          <label>
            邮箱地址
            <input
              type="email"
              autoComplete="email"
              placeholder="name@company.com"
              value={form.email}
              onChange={change('email')}
              required
            />
          </label>
          <label>
            密码
            <input
              type="password"
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              minLength={mode === 'register' ? 10 : 1}
              maxLength={128}
              value={form.password}
              onChange={change('password')}
              placeholder={mode === 'register' ? '至少 10 个字符' : '输入你的密码'}
              required
            />
          </label>
          {errorLine}
          <button className="button primary full-width" disabled={pending}>
            {pending ? '正在处理…' : mode === 'register' ? '创建账号并保存笔记' : '登录工作空间'}
            <Icon name="ArrowRight" size={17} />
          </button>
          <p className="form-footnote">密码经加盐哈希保存。请妥善保管密码，当前不提供邮件找回。</p>
        </form>
      </Modal>
    );
  if (modal.type === 'notebook')
    return (
      <Modal
        title={modal.book ? '编辑知识库' : '为知识，整理一个空间'}
        subtitle="按主题整理，让相关的思考在一起。"
        close={close}
      >
        <form className="form-stack" onSubmit={submit}>
          <label>
            知识库名称
            <input
              data-autofocus
              value={form.name}
              onChange={change('name')}
              placeholder="例如：产品研究"
              maxLength={50}
              required
            />
          </label>
          <label>
            一句话介绍
            <textarea
              value={form.description}
              onChange={change('description')}
              placeholder="这个知识库里，记录些什么？"
              maxLength={150}
              rows={3}
            />
          </label>
          {!modal.book && (
            <fieldset className="color-picker">
              <legend>分类颜色</legend>
              {['green', 'blue', 'amber', 'rose'].map((color) => (
                <button
                  type="button"
                  aria-label={{ green: '森林绿', blue: '雾蓝', amber: '麦黄', rose: '陶红' }[color]}
                  aria-pressed={form.color === color}
                  className={`color-swatch ${color} ${form.color === color ? 'selected' : ''}`}
                  key={color}
                  onClick={() => setForm({ ...form, color })}
                >
                  {form.color === color && <Icon name="Check" size={17} />}
                </button>
              ))}
            </fieldset>
          )}
          {errorLine}
          <button className="button primary full-width" disabled={pending}>
            {pending ? '正在保存…' : modal.book ? '保存知识库' : '创建知识库'}
            <Icon name="ArrowRight" size={17} />
          </button>
        </form>
      </Modal>
    );
  if (modal.type === 'settings')
    return (
      <Modal title="工作空间设置" subtitle="让这个空间，更适合你的团队。" close={close}>
        <form className="form-stack" onSubmit={submit}>
          <label>
            你的称呼
            <input
              data-autofocus
              value={form.name}
              onChange={change('name')}
              maxLength={40}
              required
            />
          </label>
          <label>
            工作空间名称
            <input
              value={form.workspace}
              onChange={change('workspace')}
              maxLength={60}
              disabled={data.workspace.role !== 'owner'}
              required
            />
          </label>
          {errorLine}
          <button className="button primary full-width" disabled={pending}>
            {pending ? '正在保存…' : '保存设置'}
          </button>
        </form>
        <div className="settings-tools">
          <button className="settings-tool" onClick={() => setModal({ type: 'team' })}>
            <Icon name="UsersRound" />
            <span>
              <strong>团队成员与邀请</strong>
              <small>查看空间成员，邀请伙伴加入</small>
            </span>
            <Icon name="ArrowUpRight" size={17} />
          </button>
          <a href="/api/export" className="settings-tool">
            <Icon name="Download" />
            <span>
              <strong>导出工作空间</strong>
              <small>下载包含知识库与全部笔记的 JSON 文件</small>
            </span>
            <Icon name="ArrowUpRight" size={17} />
          </a>
          {data.user.guest ? (
            <button className="settings-tool" onClick={() => setModal({ type: 'auth' })}>
              <Icon name="UserRoundPlus" />
              <span>
                <strong>注册账号</strong>
                <small>跨设备保存，并邀请团队成员</small>
              </span>
              <Icon name="ArrowUpRight" size={17} />
            </button>
          ) : (
            <button
              className="settings-tool danger"
              onClick={async () => {
                if (!(await beforeAuth())) return;
                await api('/auth/logout', { method: 'POST' });
                location.assign('/');
              }}
            >
              <Icon name="LogOut" />
              <span>
                <strong>退出登录</strong>
                <small>已保存的笔记会保留在你的账号中</small>
              </span>
              <Icon name="ArrowUpRight" size={17} />
            </button>
          )}
        </div>
      </Modal>
    );
  if (modal.type === 'team')
    return (
      <Modal title="让好想法，连接彼此" subtitle="邀请伙伴加入，整理属于团队的知识。" close={close}>
        <div className="team-members">
          <h3>
            空间成员 <span>{members.length}</span>
          </h3>
          {members.map((member) => (
            <div className="team-member" key={member.id}>
              <span className="profile-avatar">{member.name.slice(0, 1)}</span>
              <span>
                <strong>
                  {member.name}
                  {member.id === data.user.id && '（你）'}
                </strong>
                <small>{member.email || '演示账号'}</small>
              </span>
              <span className="role-badge">
                {{ owner: '管理员', editor: '可编辑', viewer: '只读' }[member.role]}
              </span>
            </div>
          ))}
        </div>
        {data.user.guest ? (
          <div className="team-register">
            <Icon name="UsersRound" size={28} />
            <p>创建账号后即可邀请团队成员，当前的笔记会完整保留。</p>
            <button className="button primary" onClick={() => setModal({ type: 'auth' })}>
              创建账号
            </button>
          </div>
        ) : data.workspace.role === 'owner' ? (
          <div className="invite-form">
            <label>
              新成员权限
              <select aria-label="新成员权限" value={form.role} onChange={change('role')}>
                <option value="editor">可编辑 · 创建和编辑笔记</option>
                <option value="viewer">只读 · 浏览和导出笔记</option>
              </select>
            </label>
            {invite ? (
              <>
                <label>
                  邀请链接
                  <input
                    aria-label="团队邀请链接"
                    readOnly
                    value={invite}
                    onFocus={(event) => event.target.select()}
                  />
                </label>
                <button
                  className="button primary full-width"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(invite);
                      toast('邀请链接已复制。');
                    } catch {
                      toast('请选中邀请链接后复制。');
                    }
                  }}
                >
                  <Icon name="Copy" size={17} />
                  复制邀请链接
                </button>
                <p className="form-footnote">
                  链接 7 天内有效，最多允许 20 位成员加入。获得链接的人可加入此空间。
                </p>
              </>
            ) : (
              <button
                className="button primary full-width"
                disabled={pending}
                onClick={async () => {
                  setPending(true);
                  try {
                    const result = await api('/invites', {
                      method: 'POST',
                      body: { role: form.role },
                    });
                    setInvite(`${location.origin}/?invite=${result.token}`);
                  } catch (err) {
                    setError(err.message);
                  } finally {
                    setPending(false);
                  }
                }}
              >
                <Icon name="Link2" size={17} />
                {pending ? '正在生成…' : '生成邀请链接'}
              </button>
            )}
            {errorLine}
          </div>
        ) : (
          <p className="form-footnote">联系空间管理员，邀请更多团队成员。</p>
        )}
      </Modal>
    );
  if (modal.type === 'join')
    return (
      <Modal
        title="一份来自团队的邀请"
        subtitle={join ? `加入「${join.name}」，一起记录和整理知识。` : '正在确认邀请信息…'}
        close={() => {
          history.replaceState(null, '', '/');
          close();
        }}
      >
        <div className="join-invitation">
          <Icon name="UsersRound" size={42} />
          {errorLine}
          {join && (
            <>
              <p>你将以「{join.role === 'editor' ? '可编辑成员' : '只读成员'}」身份加入。</p>
              {data.user.guest ? (
                <button
                  className="button primary full-width"
                  onClick={() => setModal({ type: 'auth' })}
                >
                  先注册或登录
                </button>
              ) : (
                <button
                  className="button primary full-width"
                  disabled={pending}
                  onClick={async () => {
                    setPending(true);
                    try {
                      await api(`/invites/${modal.token}/join`, { method: 'POST' });
                      await refresh();
                      history.replaceState(null, '', '/');
                      toast('已加入团队空间。');
                      close();
                    } catch (err) {
                      setError(err.message);
                    } finally {
                      setPending(false);
                    }
                  }}
                >
                  加入团队空间
                </button>
              )}
              {data.user.guest && (
                <p className="form-footnote">注册或登录后，再次打开邀请链接即可加入。</p>
              )}
            </>
          )}
        </div>
      </Modal>
    );
  if (modal.type === 'delete')
    return (
      <Modal
        title="永久删除这篇笔记？"
        subtitle={`「${modal.note.title || '未命名笔记'}」及其版本历史将被删除，此操作无法撤销。`}
        close={close}
      >
        <div className="confirm-actions">
          <button className="button secondary" onClick={close}>
            保留笔记
          </button>
          <button className="button destructive" onClick={() => deleteNote(modal.note, true)}>
            永久删除笔记
          </button>
        </div>
      </Modal>
    );
  return (
    <Modal title="在页间，开始记录" subtitle="一点小技巧，让记录更顺手。" close={close}>
      <div className="help-list">
        <div>
          <Icon name="Search" />
          <span>
            <strong>快速找到一篇笔记</strong>
            <p>按 ⌘ K 或 Ctrl K，搜索标题、内容或标签。</p>
          </span>
        </div>
        <div>
          <Icon name="CloudCheck" />
          <span>
            <strong>专注书写，自动保存</strong>
            <p>停止输入后自动保存到云端；⌘ S 或 Ctrl S 也可手动保存。</p>
          </span>
        </div>
        <div>
          <Icon name="History" />
          <span>
            <strong>回到先前的想法</strong>
            <p>编辑器右上角打开版本历史，可恢复最近 20 个版本。</p>
          </span>
        </div>
        <div>
          <Icon name="ShieldCheck" />
          <span>
            <strong>独立的团队空间</strong>
            <p>注册账号后可邀请同事，分配可编辑或只读权限。</p>
          </span>
        </div>
      </div>
      <p className="form-footnote">
        当前采用版本冲突保护，不提供多人同时编辑或离线编辑。访客笔记通过当前浏览器会话访问，请注册以便长期访问。
      </p>
      <p className="photo-credit">
        封面照片来自{' '}
        <a href="https://unsplash.com" target="_blank" rel="noreferrer">
          Unsplash
        </a>
        。
      </p>
    </Modal>
  );
}

createRoot(document.getElementById('root')).render(<App />);
