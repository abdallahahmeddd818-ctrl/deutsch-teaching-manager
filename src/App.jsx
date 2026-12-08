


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




