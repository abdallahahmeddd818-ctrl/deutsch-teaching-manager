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
  const [lessons, setLessons] = useState([]);
  const [groupNotes, setGroupNotes] = useState({});
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [notesDraft, setNotesDraft] = useState('');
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
    const [g, l, s, lessonResult, notesResult] = await Promise.all([
      supabase.from('teaching_groups').select('*').order('created_at', { ascending: false }),
      supabase.from('course_levels').select('*').order('created_at', { ascending: false }),
      supabase.from('sessions').select('*').order('session_date', { ascending: true }),
      supabase.from('group_lessons').select('*').order('sort_order', { ascending: true }),
      supabase.from('group_notes').select('*')
    ]);
    const problem = g.error || l.error || s.error || lessonResult.error || notesResult.error;
    if (problem) setError(problem.message);
    setGroups(g.data || []);
    setLevels(l.data || []);
    setSessions(s.data || []);
    setLessons(lessonResult.data || []);
    setGroupNotes(Object.fromEntries((notesResult.data || []).map(row => [row.group_id, row.notes || ''])));
    setLoading(false);
