</div>
            <div className="two-cols">
              <label>Course level<input value={form.level_name} onChange={e => setForm({ ...form, level_name: e.target.value })} /></label>
              <label>Start date<input type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} /></label>
            </div>
            <div className="two-cols">
              <label>Number of students<input type="number" min="0" value={form.students_count} onChange={e => setForm({ ...form, students_count: e.target.value })} /></label>
              <label>Group fee (EGP)<input type="number" min="0" value={form.group_fee} onChange={e => setForm({ ...form, group_fee: e.target.value })} /></label>
            </div>
            <label>Planned sessions<input type="number" min="1" value={form.planned_sessions} onChange={e => setForm({ ...form, planned_sessions: e.target.value })} /></label>
            <button className="primary" type="submit">Save group</button>
          </form>
        </div>
      </div>}
    </div>
  );
}

function Stat({ icon: Icon, label, value }) {
  return <div className="stat-card"><div className="stat-icon"><Icon size={18} /></div><span>{label}</span><strong>{value}</strong></div>;
}
function Progress({ level }) {
  const planned = Math.max(1, Number(level.planned_sessions || 8));
  const percent = Math.min(100, Math.round(100 * Number(level.completed_sessions || 0) / planned));
  return <div className="progress-item"><div className="progress-meta"><b>{level.level_name}</b>
    <span>{level.completed_sessions || 0}/{planned} sessions</span></div>
    <div className="progress-track"><i style={{ width: percent + '%' }} /></div>
  </div>;
}
function GroupList({ groups, levelByGroup, onAdvance, onDelete, onManage, all = false }) {
  const list = groups.filter(g => all || (levelByGroup[g.id] || []).some(l => l.status === 'active'));
  if (!list.length) return <Empty text="No teaching groups yet. Add your first group to get started." />;
  return <div className="group-list">{list.map(group => {
    const level = (levelByGroup[group.id] || []).find(l => l.status === 'active') || (levelByGroup[group.id] || [])[0];
    return <div className="group-row" key={group.id}>
      <div className="group-symbol"><GraduationCap size={20} /></div>
      <div className="group-info"><b>{group.name}</b>
        <span>{level?.level_name || 'No course'} · {group.modality} · {(group.days || []).map(n => days[n]?.slice(0, 3)).join(' / ') || 'Days TBD'}</span>
        <small>{level?.students_count ?? '—'} students · {money(level?.group_fee)}</small>
        {level && <Progress level={level} />}
      </div>
      <div className="group-actions">
        {onManage && <button className="advance-btn" onClick={() => onManage(group.id)} title="Lessons and notes"><BookOpen size={17} /></button>}
        {level?.status === 'active' && <button className="advance-btn" onClick={() => onAdvance(level)} title="Mark one session complete"><CheckCircle2 size={17} /></button>}
        <button className="delete-btn" onClick={() => onDelete(group.id)} title="Delete group"><Trash2 size={16} /></button>
      </div>
    </div>;
  })}</div>;
}
function GroupTracker({ group, lessons, notes, setNotes, newLessonTitle, setNewLessonTitle, onBack, onAddLesson, onUpdateLesson, onDeleteLesson }) {
  if (!group) return <Empty text="Group not found" />;
  const statusLabel = {
    not_started: 'Not started',
    in_progress: 'Halfway',
    completed: 'Completed'
  };
  return (
    <section className="panel full-panel tracker-panel">
      <div className="panel-head tracker-head">
        <div><button className="text-btn" onClick={onBack}>‹ Back to groups</button><h3>{group.name} · Lesson Tracker</h3><p className="muted">Manage lessons and keep notes for this group.</p></div>
      </div>
      <div className="tracker-section">
        <div className="tracker-title"><h3>Lessons</h3><span>{lessons.filter(item => item.status === 'completed').length} / {lessons.length} completed</span></div>
        {lessons.map((lesson, index) => (
          <div className="lesson-row" key={lesson.id}>
            <span className="lesson-number">{index + 1}</span>
            <input className="lesson-name" aria-label="Lesson name" defaultValue={lesson.title}
              onBlur={event => { if (event.target.value.trim() && event.target.value !== lesson.title) onUpdateLesson(lesson.id, { title: event.target.value.trim() }); }} />
            <select className={`lesson-status status-${lesson.status}`} value={lesson.status}
              onChange={event => onUpdateLesson(lesson.id, { status: event.target.value })}>
              {Object.entries(statusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <button className="delete-btn" onClick={() => onDeleteLesson(lesson.id)} title="Delete lesson"><Trash2 size={16} /></button>
          </div>
        ))}
        <div className="add-lesson-row">
          <input value={newLessonTitle} onChange={event => setNewLessonTitle(event.target.value)} placeholder="Extra lesson name (e.g. Exam or Revision)"
            onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); onAddLesson(); } }} />
          <button className="primary small" onClick={onAddLesson}><Plus size={15} /> Add lesson</button>
        </div>
      </div>
      <div className="tracker-section notes-section">
        <div className="tracker-title"><h3>Group Notes</h3><span>Auto-saved</span></div>
        <textarea value={notes} onChange={event => setNotes(event.target.value)}
          placeholder="Write where the group stopped, what was covered, and what to continue next time..." rows={6} />
      </div>
    </section>
  );
}

function Empty({ text }) {
  return <div className="empty"><div className="empty-icon"><BookOpen /></div>{text}</div>;
}
function Setup() {
  return <div className="auth-wrap"><div className="auth-card"><div className="brand-mark">D<span>·</span></div>
    <p className="eyebrow">PROJECT CONFIGURATION</p><h1>Connect your<br />workspace</h1>
    <p className="muted">Add your Supabase project URL and publishable key to the Vercel environment variables.</p>
    <div className="setup-code">VITE_SUPABASE_URL=your-project-url<br />VITE_SUPABASE_ANON_KEY=your-publishable-key</div>
    <p className="muted">Never use your service role key in the browser.</p>
  </div></div>;
}

export default App;
