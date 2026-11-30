import { randomUUID } from 'node:crypto';

export function seedWorkspace(db, workspaceId, userId) {
  const now = Date.now();
  const notebooks = [
    {
      name: '产品与设计',
      color: 'green',
      icon: 'Layers',
      description: '从最初的想法，到每一个体验细节',
    },
    {
      name: '团队协作',
      color: 'blue',
      icon: 'Users',
      description: '把讨论、共识和行动留在同一个地方',
    },
    {
      name: '学习与灵感',
      color: 'amber',
      icon: 'Lightbulb',
      description: '收藏值得反复阅读和思考的内容',
    },
  ];
  const ids = notebooks.map((book) => {
    const id = randomUUID();
    db.prepare(
      'INSERT INTO notebooks (id, workspace_id, name, color, icon, description, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ).run(id, workspaceId, book.name, book.color, book.icon, book.description, now);
    return id;
  });
  const notes = [
    {
      title: '让每一个好想法，都有迹可循',
      icon: 'Leaf',
      book: 0,
      pinned: 1,
      tags: ['产品思考', '置顶'],
      cover: 'botanical',
      content:
        '<h2>从一页笔记开始</h2><p>有些想法出现在会议结束之后，有些灵感来自路上的一次观察。先记录下来，再慢慢把它们连成线。</p><blockquote><p>好的记录，是下一次思考的起点。</p></blockquote><h2>在页间，你可以</h2><ul><li><p>用知识库整理不同主题，把相关的笔记放在一起</p></li><li><p>添加标签，通过关键词找回一段想法</p></li><li><p>把重要的笔记置顶，让下一步行动始终清晰</p></li></ul><p>这是一份可以直接编辑的演示笔记。点击这里，写下你的第一个想法。</p>',
    },
    {
      title: '产品设计原则',
      icon: 'Compass',
      book: 0,
      pinned: 1,
      tags: ['设计', '方法论'],
      content:
        '<h2>先把问题说清楚</h2><p>设计的第一步，是确认我们正在为谁解决什么问题。每一次取舍，都应该回到用户的真实场景。</p><h2>我们的工作方式</h2><ol><li><p><strong>让重要的事更容易。</strong>减少路径上的阻力，为主要操作留出足够的空间。</p></li><li><p><strong>把复杂留在背后。</strong>用清楚的文字，让用户知道现在发生了什么。</p></li><li><p><strong>给每次操作一个回应。</strong>保存、加载与失败，都应当有可见的反馈。</p></li></ol><h2>评审清单</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked></label><div><p>核心路径可以通过键盘完成</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>检查空状态、错误状态和移动端布局</p></div></li></ul>',
    },
    {
      title: '团队周会 · 讨论与行动',
      icon: 'CalendarDays',
      book: 1,
      pinned: 1,
      tags: ['会议纪要'],
      content:
        '<h2>这次会议要解决什么</h2><p>同步项目进展，明确当前阻塞，并为每一项行动指定下一步。</p><h2>讨论记录</h2><ul><li><p>产品：梳理核心使用路径，减少首次使用时需要理解的概念。</p></li><li><p>设计：完善编辑器的键盘操作和手机阅读体验。</p></li><li><p>研发：验证笔记持久化、权限隔离与异常恢复。</p></li></ul><h2>下一步行动</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>整理本周需要验证的问题</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>在下次会议前补充验证结果</p></div></li></ul>',
    },
    {
      title: '关于留白的一点思考',
      icon: 'Feather',
      book: 0,
      tags: ['设计', '灵感'],
      content:
        '<h2>留白也是信息</h2><p>当界面上的每个元素都在争夺注意力时，用户反而更难找到重要的内容。留白能让结构被看见，让信息之间的关系更清楚。</p><p>试着在下一次设计评审里，先看那些可以被移除的部分，再讨论需要增加什么。</p>',
    },
    {
      title: '阅读笔记：如何整理知识',
      icon: 'BookOpen',
      book: 2,
      tags: ['阅读', '知识管理'],
      content:
        '<h2>记录理解，而不是复制内容</h2><p>读完一个章节后，用自己的话写下最重要的观点。把它与你已经知道的事情联系起来，并记录还没有想清楚的问题。</p><h2>三个可以马上实践的方法</h2><ul><li><p>一篇笔记围绕一个主题</p></li><li><p>为笔记起一个未来能搜到的标题</p></li><li><p>定期回看，让零散记录变成可复用的知识</p></li></ul>',
    },
    {
      title: '新成员入门指南',
      icon: 'Sparkles',
      book: 1,
      tags: ['团队', '指南'],
      content:
        '<h2>欢迎加入团队</h2><p>先从这里了解团队的知识整理方式，再创建属于自己的第一篇笔记。</p><h2>开始之前</h2><ol><li><p>浏览「产品与设计」，了解设计原则和产品思考。</p></li><li><p>在「团队协作」中查看会议纪要和协作约定。</p></li><li><p>通过设置中的邀请功能，邀请同事加入同一个工作空间。</p></li></ol><p>笔记会在停止输入后自动保存。右上角的状态会告诉你保存是否完成。</p>',
    },
    {
      title: '一个想法收集箱',
      icon: 'Inbox',
      book: 2,
      tags: ['灵感'],
      content:
        '<h2>先记录，再整理</h2><p>暂时还没有归属的念头，都可以先放在这里。记录的门槛越低，留下来的想法就越多。</p><ul><li><p>一个值得讨论的产品细节</p></li><li><p>一段读完后还在回想的话</p></li><li><p>一次可以改进工作方式的观察</p></li></ul>',
    },
    {
      title: '把目标拆成下一步',
      icon: 'Target',
      book: 1,
      tags: ['工作方法'],
      content:
        '<h2>从行动开始</h2><p>一个好的下一步行动，是你能清楚描述、现在就能开始做的事。把模糊的目标拆成具体步骤，并在完成后回看结果。</p><h2>行动清单</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked></label><div><p>描述需要解决的问题</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>列出可以验证的假设</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>选择一项今天可以完成的验证</p></div></li></ul>',
    },
  ];
  notes.forEach((note, index) => {
    const updatedAt = now - index * 55 * 60 * 1000;
    db.prepare(
      `INSERT INTO notes
      (id, workspace_id, notebook_id, title, content, icon, tags, pinned, cover, created_by, updated_by, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      randomUUID(),
      workspaceId,
      ids[note.book],
      note.title,
      note.content,
      note.icon,
      JSON.stringify(note.tags),
      note.pinned || 0,
      note.cover || '',
      userId,
      userId,
      updatedAt,
      updatedAt,
    );
  });
}
