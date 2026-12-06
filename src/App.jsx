import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  CalendarDays,
  CheckCircle2,
  Circle,
  Edit3,
  Flame,
  LayoutGrid,
  Lock,
  Palette,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from "lucide-react";

const STORAGE_KEY = "my_daily_streak_full_v3";

const DEFAULT_HABITS = [
  { id: "h1", title: "Học bài & ôn tập mỗi ngày", xp: 30, tag: "Học tập" },
  { id: "h2", title: "Vận động / thể thao 20 phút", xp: 25, tag: "Sức khỏe" },
  { id: "h3", title: "Đọc sách / nghe nhạc thư giãn", xp: 20, tag: "Cá nhân" },
];

const TAGS = ["Học tập", "Sức khỏe", "Cá nhân", "Mục tiêu"];

const THEMES = [
  {
    id: "midnight",
    name: "Đêm Sâu",
    subtitle: "Mở sẵn từ đầu",
    unlockXp: 0,
    pageBg: "bg-slate-950",
    cardBg: "bg-slate-900",
    subBg: "bg-slate-950",
    border: "border-slate-800",
    accentBtn: "bg-sky-500 hover:bg-sky-400 text-slate-950",
    accentText: "text-sky-400",
    badge: "bg-sky-500/15 border-sky-400/30 text-sky-300",
    bar: "from-sky-500 to-emerald-400",
    swatch: "from-slate-800 via-sky-500 to-emerald-400",
  },
  {
    id: "sunset",
    name: "Bình Minh Cam",
    subtitle: "Mở khóa ở 100 XP",
    unlockXp: 100,
    pageBg: "bg-[#160d0a]",
    cardBg: "bg-[#241510]",
    subBg: "bg-[#160d0a]",
    border: "border-amber-900/50",
    accentBtn: "bg-amber-400 hover:bg-amber-300 text-stone-950",
    accentText: "text-amber-400",
    badge: "bg-amber-500/15 border-amber-400/30 text-amber-300",
    bar: "from-amber-400 to-rose-500",
    swatch: "from-amber-500 via-orange-500 to-rose-500",
  },
  {
    id: "ocean",
    name: "Đại Dương Xanh",
    subtitle: "Mở khóa ở 250 XP",
    unlockXp: 250,
    pageBg: "bg-[#06131a]",
    cardBg: "bg-[#0c202b]",
    subBg: "bg-[#06131a]",
    border: "border-cyan-900/50",
    accentBtn: "bg-cyan-400 hover:bg-cyan-300 text-slate-950",
    accentText: "text-cyan-400",
    badge: "bg-cyan-500/15 border-cyan-400/30 text-cyan-300",
    bar: "from-cyan-400 to-teal-400",
    swatch: "from-cyan-400 via-teal-400 to-blue-500",
  },
  {
    id: "cyber",
    name: "Neon Tím",
    subtitle: "Mở khóa ở 450 XP",
    unlockXp: 450,
    pageBg: "bg-[#11091d]",
    cardBg: "bg-[#1d1030]",
    subBg: "bg-[#11091d]",
    border: "border-purple-800/50",
    accentBtn: "bg-fuchsia-400 hover:bg-fuchsia-300 text-slate-950",
    accentText: "text-fuchsia-400",
    badge: "bg-fuchsia-500/15 border-fuchsia-400/30 text-fuchsia-300",
    bar: "from-fuchsia-500 to-violet-400",
    swatch: "from-fuchsia-500 via-purple-500 to-indigo-500",
  },
];

function getDateKey(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function App() {
  const [habits, setHabits] = useState(DEFAULT_HABITS);
  const [completions, setCompletions] = useState({});
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [lastStreakDate, setLastStreakDate] = useState(null);
  const [xp, setXp] = useState(0);
  const [activeThemeId, setActiveThemeId] = useState("midnight");

  const [activeTab, setActiveTab] = useState("today");
  const [filterMode, setFilterMode] = useState("all");

  const [newHabitTitle, setNewHabitTitle] = useState("");
  const [newHabitXp, setNewHabitXp] = useState(25);
  const [newHabitTag, setNewHabitTag] = useState("Học tập");

  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [editingXp, setEditingXp] = useState(25);
  const [editingTag, setEditingTag] = useState("Học tập");

  const [toast, setToast] = useState("");
  const [notifPermission, setNotifPermission] = useState(() =>
    typeof window !== "undefined" && "Notification" in window
      ? Notification.permission
      : "unsupported"
  );

  const toastTimerRef = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 2400);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed.habits) && parsed.habits.length > 0) {
        setHabits(parsed.habits);
      }
      if (parsed.completions && typeof parsed.completions === "object") {
        setCompletions(parsed.completions);
      }
      if (typeof parsed.streak === "number") setStreak(parsed.streak);
      if (typeof parsed.bestStreak === "number") setBestStreak(parsed.bestStreak);
      if (parsed.lastStreakDate) setLastStreakDate(parsed.lastStreakDate);
      if (typeof parsed.xp === "number") setXp(parsed.xp);
      if (typeof parsed.activeThemeId === "string") {
        setActiveThemeId(parsed.activeThemeId);
      }
    } catch {
      // Bỏ qua lỗi đọc dữ liệu
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          habits,
          completions,
          streak,
          bestStreak,
          lastStreakDate,
          xp,
          activeThemeId,
        })
      );
    } catch {
      // Bỏ qua lỗi lưu trữ
    }
  }, [habits, completions, streak, bestStreak, lastStreakDate, xp, activeThemeId]);

  const currentTheme = useMemo(
    () => THEMES.find((t) => t.id === activeThemeId) || THEMES[0],
    [activeThemeId]
  );

  useEffect(() => {
    const unlocked = xp >= currentTheme.unlockXp;
    if (!unlocked) {
      setActiveThemeId("midnight");
    }
  }, [xp, currentTheme]);

  const todayKey = getDateKey(0);
  const yesterdayKey = getDateKey(-1);

  const completedTodayIds = completions[todayKey] || [];
  const completedCount = completedTodayIds.length;
  const totalCount = habits.length;
  const progressPercent =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const level = useMemo(() => Math.floor(xp / 100) + 1, [xp]);
  const levelProgress = xp % 100;

  const filteredHabits = useMemo(() => {
    if (filterMode === "active") {
      return habits.filter((h) => !completedTodayIds.includes(h.id));
    }
    if (filterMode === "done") {
      return habits.filter((h) => completedTodayIds.includes(h.id));
    }
    return habits;
  }, [habits, completedTodayIds, filterMode]);

  const last7Days = useMemo(() => {
    return Array.from({ length: 7 }, (_, idx) => {
      const offset = idx - 6;
      const key = getDateKey(offset);
      const doneList = completions[key] || [];
      return {
        key,
        label: offset === 0 ? "Hôm nay" : key.slice(5),
        doneCount: doneList.length,
        totalCount,
        isFull: totalCount > 0 && doneList.length >= totalCount,
      };
    });
  }, [completions, totalCount]);

  const toggleHabit = (habit) => {
    const isDone = completedTodayIds.includes(habit.id);
    const nextIds = isDone
      ? completedTodayIds.filter((id) => id !== habit.id)
      : [...completedTodayIds, habit.id];

    const deltaXp = isDone ? -habit.xp : habit.xp;
    const nextXp = Math.max(0, xp + deltaXp);
    const allDoneNow = totalCount > 0 && nextIds.length === totalCount;
    const wasAllDoneBefore = totalCount > 0 && completedCount === totalCount;

    let nextStreak = streak;
    let nextLastDate = lastStreakDate;

    if (allDoneNow && !wasAllDoneBefore) {
      nextStreak =
        lastStreakDate === yesterdayKey ? streak + 1 : Math.max(1, streak + 1);
      nextLastDate = todayKey;
      showToast(`Hoàn thành 100%! Chuỗi ${nextStreak} ngày 🔥`);
    } else if (!allDoneNow && wasAllDoneBefore && lastStreakDate === todayKey) {
      nextStreak = Math.max(0, streak - 1);
      nextLastDate = yesterdayKey;
    } else if (!isDone) {
      const newlyUnlocked = THEMES.filter(
        (t) => t.unlockXp > xp && t.unlockXp <= nextXp
      );
      if (newlyUnlocked.length > 0) {
        showToast(
          `+${habit.xp} XP • Mở khóa theme "${newlyUnlocked[newlyUnlocked.length - 1].name}"!`
        );
      } else {
        showToast(`+${habit.xp} XP`);
      }
    }

    setCompletions((prev) => ({ ...prev, [todayKey]: nextIds }));
    setXp(nextXp);
    setStreak(nextStreak);
    setBestStreak((prev) => Math.max(prev, nextStreak));
    setLastStreakDate(nextLastDate);
  };

  const handleAddHabit = (e) => {
    e.preventDefault();
    const title = newHabitTitle.trim();
    if (!title) return;
    setHabits((prev) => [
      ...prev,
      {
        id: `h_${Date.now()}`,
        title,
        xp: Number(newHabitXp) || 20,
        tag: newHabitTag,
      },
    ]);
    setNewHabitTitle("");
    setNewHabitXp(25);
    showToast("Đã thêm mục tiêu mới");
  };

  const startEditing = (habit) => {
    setEditingId(habit.id);
    setEditingTitle(habit.title);
    setEditingXp(habit.xp);
    setEditingTag(habit.tag || "Cá nhân");
  };

  const saveEditing = (id) => {
    const trimmed = editingTitle.trim();
    if (!trimmed) return;
    setHabits((prev) =>
      prev.map((h) =>
        h.id === id
          ? { ...h, title: trimmed, xp: Number(editingXp) || 20, tag: editingTag }
          : h
      )
    );
    setEditingId(null);
    showToast("Đã cập nhật mục tiêu");
  };

  const handleDeleteHabit = (id) => {
    setHabits((prev) => prev.filter((h) => h.id !== id));
    setCompletions((prev) => ({
      ...prev,
      [todayKey]: (prev[todayKey] || []).filter((doneId) => doneId !== id),
    
