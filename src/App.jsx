import React, { useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  LayoutDashboard, Users, CalendarDays, Wallet, Archive, Plus, LogOut,
  BookOpen, CheckCircle2, Clock3, Menu, X, Trash2, ChevronRight, GraduationCap
} from 'lucide-react';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && key ? createClient(url, key) : null;

const nav = [
  ['Dashboard', LayoutDashboard],
  ['My Groups', Users],
  ['Schedule', CalendarDays],
  ['Finance', Wallet],
  ['Archive', Archive]
];
const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const money = n => new Intl.NumberFormat('en-EG', {
  style: 'currency', currency: 'EGP', maximumFractionDigits: 0
}).format(Number(n || 0));
const formatTime = value => {
  if (!value) return 'Time TBD';
  const [hours, minutes] = value.slice(0, 5).split(':').map(Number);
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${hour12}:${String(minutes).padStart(2, '0')} ${suffix}`;
};
const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};

function App() {
  const [session, setSession] = useState(null);
  const [page, setPage] = useState('Dashboard');
  const [groups, setGroups] = useState([]);
  const [levels, setLevels] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
const [newPassword, setNewPassword] = useState('');
const [confirmPassword, setConfirmPassword] = useState('');
  const [form, setForm] = useState({
    name: '', source: 'my_own_group', academy_name: '', branch: '',
    modality: 'online', days: [], start_time: '18:00', end_time: '20:00',
    level_name: 'A1.1', start_date: new Date().toISOString().slice(0, 10),
    students_count: '', group_fee: '', planned_sessions: 8
  });

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) loadData();
  }, [session]);

  async function loadData() {
    setLoading(true);
    setError('');
    const [g, l, s] = await Promise.all([
      supabase.from('teaching_groups').select('*').order('created_at', { ascending: false }),
      supabase.from('course_levels').select('*').order('created_at', { ascending: false }),
      supabase.from('sessions').select('*').order('session_date', { ascending: true })
    ]);
    const problem = g.error || l.error || s.error;
    if (problem) setError(problem.message);
    setGroups(g.data || []);
    setLevels(l.data || []);
    setSessions(s.data || []);
    setLoading(false);
  }

  async function auth(e) {
    e.preventDefault();
    const formElement = e.currentTarget;
    const mode = e.nativeEvent?.submitter?.value || 'signin';
    const fd = new FormData(formElement);
    const email = fd.get('email');
    const password = fd.get('password');
    setError('');
    const result = mode === 'signup'
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    if (result.error) {
      setError(result.error.message);
    } else if (mode === 'signup') {
      setError('Account request sent. Check your email to confirm your account, then sign in.');
    }
  }
  async function changePassword(e) {
  e.preventDefault();
  setError('');

  if (newPassword.length < 6) {
    setError('Password must be at least 6 characters.');
    return;
  }

  if (newPassword !== confirmPassword) {
    setError('Passwords do not match.');
    return;
  }

  const { error } = await supabase.auth.updateUser({
    password: newPassword
  });

  if (error) {
    setError(error.message);
  } else {
    setShowPasswordForm(false);
    setNewPassword('');
    setConfirmPassword('');
    alert('Password changed successfully!');
  }
}

  async function addGroup(e) {
    e.preventDefault();
    setError('');
    const payload = {
      name: form.name,
      source: form.source,
      academy_name: form.academy_name || null,
      branch: form.branch || null,
      modality: form.modality,
      days: form.days.map(d => days.indexOf(d)),
      start_time: form.start_time,
      end_time: form.end_time
    };
    const { data: group, error: groupError } = await supabase
      .from('teaching_groups').insert(payload).select().single();
    if (groupError) {
      setError(groupError.message);
      return;
    }
    const { error: levelError } = await supabase.from('course_levels').insert({
      group_id: group.id,
      level_name: form.level_name,
      start_date: form.start_date,
      students_count: form.students_count === '' ? null : Number(form.students_count),
      group_fee: form.group_fee === '' ? null : Number(form.group_fee),
      planned_sessions: Number(form.planned_sessions) || 8
    });
    if (levelError) {
      setError(levelError.message);
      return;
    }
    setShowForm(false);
    setForm({
      name: '', source: 'my_own_group', academy_name: '', branch: '',
      modality: 'online', days: [], start_time: '18:00', end_time: '20:00',
      level_name: 'A1.1', start_date: new Date().toISOString().slice(0, 10),
      students_count: '', group_fee: '', planned_sessions: 8
    });
    await loadData();
  }

  async function completeSession(level) {
    const done = Number(level.completed_sessions || 0) + 1;
    const date = new Date().toISOString().slice(0, 10);
    const completed = done >= Number(level.planned_sessions || 8);
    const { error: updateError } = await supabase.from('course_levels')
      .update({
        completed_sessions: done,
        status: completed ? 'completed' : 'active',
        completed_at: completed ? date : null
      }).eq('id', level.id);
    if (updateError) setError(updateError.message);
    else loadData();
  }

  async function deleteGroup(id) {
    if (!window.confirm('Delete this group and its course history?')) return;
    const { error: deleteError } = await supabase.from('teaching_groups').delete().eq('id', id);
    if (deleteError) setError(deleteError.message);
    else loadData();
  }

  const active = levels.filter(l => l.status === 'active');
  const archived = levels.filter(l => l.status !== 'active');
  const expected = levels.reduce((a, l) => a + Number(l.group_fee || 0), 0);
  const collected = levels.reduce((a, l) => a + Number(l.paid_amount || 0), 0);
  const studentTotal = active.reduce((a, l) => a + Number(l.students_count || 0), 0);
  const levelByGroup = useMemo(() => levels.reduce((o, l) => {
    (o[l.group_id] ||= []).push(l);
    return o;
  }, {}), [levels]);

  if (!supabase) return <Setup />;
  if (loading && !session) return <div className="loading">Loading your workspace…</div>;

  if (!session) {
    return (
      <div className="auth-wrap">
        <div className="auth-card">
          <div className="brand-mark">D<span>·</span></div>
          <p className="eyebrow">PERSONAL TEACHING MANAGER</p>
          <h1>Deutsch mit<br />Herr Abdallah</h1>
          <p className="muted">Your groups, lessons and finances — in one place.</p>
          <form onSubmit={auth}>
            <input name="email" type="email" placeholder="Email address" required />
            <input name="password" type="password" placeholder="Password (at least 6 characters)" minLength="6" required />
            <div className="auth-actions">
              <button type="submit" name="mode" value="signin" className="primary">Sign in</button>
              <button type="submit" name="mode" value="signup" className="secondary">Create account</button>
            </div>
          </form>
          {error && <p className="error">{error}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">D<span>·</span></div>
          <div><b>Deutsch mit</b><strong>Herr Abdallah</strong></div>
          <button className="close-nav" onClick={() => setMobileNav(false)}><X /></button>
        </div>
        <div className="side-label">WORKSPACE</div>
        {nav.map(([name, Icon]) => (
          <button key={name} onClick={() => { setPage(name); setMobileNav(false); }}
            className={`nav-item ${page === name ? 'selected' : ''}`}>
            <Icon size={18} />{name}
            {name === 'My Groups' && <span className="nav-count">{active.length}</span>}
          </button>
        ))}
        <div className="sidebar-bottom">
          <div className="profile"><div className="avatar">A</div>
            <div><b>Abdallah</b><small>Personal workspace</small></div>
          </div>
        <button className="logout" onClick={() => setShowPasswordForm(true)}>
  Change Password
</button>
          <button className="logout" onClick={() => supabase.auth.signOut()}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="menu-btn" onClick={() => setMobileNav(true)}><Menu /></button>
          <div><span className="eyebrow">YOUR TEACHING WORKSPACE</span><b>{page}</b></div>
          <button className="primary small" onClick={() => setShowForm(true)}><Plus size={16} /> Add group</button>
        </header>

        {error && <p className="error page-error">{error}</p>}

        {page === 'Dashboard' && <>
          <section className="welcome">
            <div><p className="eyebrow">YOUR WORKSPACE</p>
              <h1>{greeting()}, Abdallah<span>.</span></h1>
              <p className="muted">Here’s what’s happening with your teaching.</p>
            </div>
            <div className="welcome-icon"><GraduationCap size={32} /></div>
          </section>
          <section className="stats">
            <Stat icon={Users} label="Active groups" value={active.length} />
            <Stat icon={BookOpen} label="Active students" value={studentTotal} />
            <Stat icon={Wallet} label="Expected fees" value={money(expected)} />
            <Stat icon={CheckCircle2} label="Collected" value={money(collected)} />
          </section>
          <div className="content-grid">
            <section className="panel">
              <div className="panel-head"><div><h3>Active groups</h3><p className="muted">Your current teaching groups</p></div>
                <button className="text-btn" onClick={() => setPage('My Groups')}>View all <ChevronRight size={15} /></button>
              </div>
              <GroupList groups={groups} levelByGroup={levelByGroup} onAdvance={completeSession} onDelete={deleteGroup} />
            </section>
          </div>
        </>}

        {page === 'My Groups' && <section className="panel full-panel">
          <div className="panel-head"><div><h3>All teaching groups</h3><p className="muted">One group can meet on multiple days.</p></div>
            <button className="primary small" onClick={() => setShowForm(true)}><Plus size={16} /> Add group</button>
          </div>
          <GroupList groups={groups} levelByGroup={levelByGroup} onAdvance={completeSession} onDelete={deleteGroup} all />
        </section>}

        {page === 'Schedule' && <section className="panel full-panel">
          <h3>Weekly schedule</h3><p className="muted">Meetings are shown on every selected day.</p>
          <div className="schedule-grid">
            {days.map((day, i) => <div className="day-column" key={day}><h4>{day}</h4>
              {groups.filter(g => (g.days || []).includes(i)).map(g => <div className="event" key={g.id}>
                <b>{g.name}</b><span>{formatTime(g.start_time)} – {formatTime(g.end_time)}</span>
                <small>{g.modality}</small>
              </div>)}
            </div>)}
          </div>
        </section>}

        {page === 'Finance' && <>
          <section className="stats">
            <Stat icon={Wallet} label="Expected fees" value={money(expected)} />
            <Stat icon={CheckCircle2} label="Collected" value={money(collected)} />
            <Stat icon={Clock3} label="Outstanding" value={money(Math.max(0, expected - collected))} />
          </section>
          <section className="panel full-panel">
            <h3>Course fee tracking</h3>
            <p className="muted">Fees are recorded per group and course level.</p>
            <div className="table-wrap"><table><thead><tr>
              <th>Group / Level</th><th>Expected</th><th>Paid</th><th>Outstanding</th><th>Status</th>
            </tr></thead><tbody>
              {levels.map(level => {
                const group = groups.find(g => g.id === level.group_id);
                const paid = Number(level.paid_amount || 0);
                const fee = Number(level.group_fee || 0);
                return <tr key={level.id}>
                  <td><b>{group?.name || 'Group'}</b><small>{level.level_name}</small></td>
                  <td>{money(fee)}</td><td>{money(paid)}</td><td>{money(Math.max(0, fee - paid))}</td>
                  <td><span className={`pill ${level.payment_status || 'pending'}`}>{level.payment_status || 'pending'}</span></td>
                </tr>;
              })}
            </tbody></table></div>
          </section>
        </>}

        {page === 'Archive' && <section className="panel full-panel">
          <h3>Completed courses</h3><p className="muted">Your completed course history.</p>
          {archived.length ? archived.map(level => <div className="archive-row" key={level.id}>
            <Archive size={18} /><div><b>{groups.find(g => g.id === level.group_id)?.name || 'Group'}</b>
              <small>{level.level_name} · {level.completed_at || 'Completed'}</small></div>
            <span>{money(level.group_fee)}</span>
          </div>) : <Empty text="Completed courses will appear here" />}
        </section>}
      </main>

     {showPasswordForm && (
  <div className="modal-backdrop">
    <div className="modal">
      <div className="modal-head">
        <h2>Change Password</h2>
        <button
          className="icon-btn"
          onClick={() => setShowPasswordForm(false)}
        >
          <X />
        </button>
      </div>

      <form onSubmit={changePassword}>
        <label>
          New Password
          <input
            type="password"
            minLength="6"
            required
            value={newPassword}
            onChange={e => setNewPassword(e.target.value)}
          />
        </label>

        <label>
          Confirm New Password
          <input
            type="password"
            minLength="6"
            required
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
          />
        </label>

        <button className="primary" type="submit">
          Update Password
        </button>
      </form>
    </div>
  </div>
)}
      {showForm && <div className="modal-backdrop" onClick={() => setShowForm(false)}>
        <div className="modal" onClick={e => e.stopPropagation()}>
          <div className="modal-head"><div><p className="eyebrow">WORKSPACE SETUP</p><h2>Add a teaching group</h2></div>
            <button className="icon-btn" onClick={() => setShowForm(false)}><X /></button>
          </div>
          <form onSubmit={addGroup}>
            <label>Group name<input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. A1.1 Online" /></label>
            <div className="two-cols">
              <label>Source<select value={form.source} onChange={e => setForm({ ...form, source: e.target.value })}>
                <option value="my_own_group">My Own Group</option><option value="external_academy">External Academy</option><option value="private_student">Private Student</option>
              </select></label>
              <label>Modality<select value={form.modality} onChange={e => setForm({ ...form, modality: e.target.value })}>
                <option value="online">Online</option><option value="offline">Offline</option>
              </select></label>
            </div>
            <div className="two-cols">
              <label>Academy name<input value={form.academy_name} onChange={e => setForm({ ...form, academy_name: e.target.value })} /></label>
              <label>Branch<input value={form.branch} onChange={e => setForm({ ...form, branch: e.target.value })} /></label>
            </div>
            <label>Teaching days</label>
            <div className="day-picks">{days.map(day => <label key={day}>
              <input type="checkbox" checked={form.days.includes(day)} onChange={e => setForm({
                ...form, days: e.target.checked ? [...form.days, day] : form.days.filter(d => d !== day)
              })} />{day.slice(0, 3)}
            </label>)}</div>
            <div className="two-cols">
              <label>Start time<input type="time" value={form.start_time} onChange={e => setForm({ ...form, start_time: e.target.value })} /></label>
              <label>End time<input type="time" value={form.end_time} onChange={e => setForm({ ...form, end_time: e.target.value })} /></label>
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
function GroupList({ groups, levelByGroup, onAdvance, onDelete, all = false }) {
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
        {level?.status === 'active' && <button className="advance-btn" onClick={() => onAdvance(level)} title="Mark one session complete"><CheckCircle2 size={17} /></button>}
        <button className="delete-btn" onClick={() => onDelete(group.id)} title="Delete group"><Trash2 size={16} /></button>
      </div>
    </div>;
  })}</div>;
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
