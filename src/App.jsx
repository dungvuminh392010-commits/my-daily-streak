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

  const [activeTab, setActiveTab] = useState("today"); // "today" | "history" | "themes"
  const [filterMode, setFilterMode] = useState("all"); // "all" | "active" | "done"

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
    }));
    if (editingId === id) setEditingId(null);
    showToast("Đã xóa mục tiêu");
  };

  const handleResetToday = () => {
    const refunded = habits
      .filter((h) => completedTodayIds.includes(h.id))
      .reduce((sum, h) => sum + h.xp, 0);

    setCompletions((prev) => ({ ...prev, [todayKey]: [] }));
    setXp((prev) => Math.max(0, prev - refunded));
    if (lastStreakDate === todayKey) {
      setStreak((prev) => Math.max(0, prev - 1));
      setLastStreakDate(yesterdayKey);
    }
    showToast("Đã đặt lại trạng thái hôm nay");
  };

  const handleSelectTheme = (theme) => {
    if (xp < theme.unlockXp) {
      showToast(`Cần ${theme.unlockXp} XP để mở khóa "${theme.name}"`);
      return;
    }
    setActiveThemeId(theme.id);
    showToast(`Đã áp dụng theme ${theme.name}`);
  };

  const triggerTestNotification = async (currentStreak, doneCount, allCount) => {
    const bodyText = `Chuỗi ${currentStreak} ngày • Hôm nay xong ${doneCount}/${allCount} mục tiêu.`;
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification("MY DAILY STREAK", {
        body: bodyText,
        tag: "daily-streak-reminder",
      });
    } else {
      new Notification("MY DAILY STREAK", { body: bodyText });
    }
  };

  const handleReminderClick = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      showToast("Trình duyệt này chưa hỗ trợ thông báo");
      return;
    }
    try {
      if (Notification.permission === "granted") {
        setNotifPermission("granted");
        await triggerTestNotification(streak, completedCount, totalCount);
        showToast("Đã gửi thông báo nhắc nhở!");
        return;
      }
      if (Notification.permission === "denied") {
        setNotifPermission("denied");
        showToast("Thông báo đang bị chặn trong cài đặt");
        return;
      }
      const result = await Notification.requestPermission();
      setNotifPermission(result);
      if (result === "granted") {
        await triggerTestNotification(streak, completedCount, totalCount);
        showToast("Đã bật thông báo!");
      } else {
        showToast("Bạn chưa cấp quyền thông báo");
      }
    } catch {
      showToast("Không thể gửi thông báo lúc này");
    }
  };

  return (
    <div className={`min-h-screen ${currentTheme.pageBg} text-slate-100 pb-14 transition-colors duration-300`}>
      <div className="mx-auto max-w-md px-4 pt-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <div
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${currentTheme.badge}`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{currentTheme.name.toUpperCase()}</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white mt-2">
              MY DAILY STREAK
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Ngày {todayKey} • Kỷ lục {bestStreak} ngày
            </p>
          </div>

          <button
            type="button"
            onClick={handleReminderClick}
            className={`inline-flex items-center gap-1.5 rounded-xl ${currentTheme.cardBg} hover:opacity-90 border ${currentTheme.border} px-3 py-2.5 text-xs font-semibold text-slate-200 shrink-0`}
          >
            <Bell className={`w-4 h-4 ${currentTheme.accentText}`} />
            <span>{notifPermission === "granted" ? "Nhắc ngay" : "Nhắc nhở"}</span>
          </button>
        </div>

        {toast && (
          <div
            className={`mb-4 rounded-xl border px-3.5 py-2 text-center text-xs font-semibold ${currentTheme.badge}`}
          >
            {toast}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className={`rounded-2xl ${currentTheme.cardBg} border ${currentTheme.border} p-4`}>
            <div className="flex items-center justify-between text-amber-400 mb-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Chuỗi hiện tại
              </span>
              <Flame className="w-5 h-5" />
            </div>
            <div className="text-3xl font-black text-white">
              {streak} <span className="text-sm font-normal text-slate-400">ngày</span>
            </div>
          </div>

          <div className={`rounded-2xl ${currentTheme.cardBg} border ${currentTheme.border} p-4`}>
            <div className="flex items-center justify-between text-emerald-400 mb-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Cấp {level} • XP
              </span>
              <Trophy className="w-5 h-5" />
            </div>
            <div className="text-3xl font-black text-white">
              {xp} <span className="text-sm font-normal text-slate-400">XP</span>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${levelProgress}%` }}
              />
            </div>
          </div>
        </div>

        <div className={`grid grid-cols-3 gap-1.5 rounded-2xl ${currentTheme.cardBg} border ${currentTheme.border} p-1.5 mb-4`}>
          <button
            type="button"
            onClick={() => setActiveTab("today")}
            className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-bold transition ${
              activeTab === "today"
                ? currentTheme.accentBtn
                : "text-slate-400 hover:text-white"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Hôm nay</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-bold transition ${
              activeTab === "history"
                ? currentTheme.accentBtn
                : "text-slate-400 hover:text-white"
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            <span>7 ngày</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("themes")}
            className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-bold transition ${
              activeTab === "themes"
                ? currentTheme.accentBtn
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Chủ đề</span>
          </button>
        </div>

        {activeTab === "today" && (
          <>
            <div className={`rounded-2xl ${currentTheme.cardBg} border ${currentTheme.border} p-4 mb-4`}>
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="font-semibold text-slate-200">Tiến độ hôm nay</span>
                <span className={`font-bold ${currentTheme.accentText}`}>
                  {completedCount}/{totalCount} ({progressPercent}%)
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full bg-gradient-to-r ${currentTheme.bar} transition-all duration-300`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <form
              onSubmit={handleAddHabit}
              className={`rounded-2xl ${currentTheme.cardBg} border ${currentTheme.border} p-3.5 mb-4 flex flex-col gap-2.5`}
            >
              <input
                type="text"
                value={newHabitTitle}
                onChange={(e) => setNewHabitTitle(e.target.value)}
                placeholder="Thêm thói quen hoặc mục tiêu mới..."
                className={`w-full rounded-xl ${currentTheme.subBg} border ${currentTheme.border} px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none`}
              />
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <select
                    value={newHabitTag}
                    onChange={(e) => setNewHabitTag(e.target.value)}
                    className={`rounded-lg ${currentTheme.subBg} border ${currentTheme.border} px-2.5 py-1.5 text-xs font-semibold text-slate-200`}
                  >
                    {TAGS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newHabitXp}
                    onChange={(e) => setNewHabitXp(Number(e.target.value))}
                    className={`rounded-lg ${currentTheme.subBg} border ${currentTheme.border} px-2.5 py-1.5 text-xs font-semibold text-slate-200`}
                  >
                    <option value={15}>+15 XP</option>
                    <option value={25}>+25 XP</option>
                    <option value={40}>+40 XP</option>
                    <option value={50}>+50 XP</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className={`inline-flex items-center gap-1.5 rounded-xl ${currentTheme.accentBtn} font-bold text-xs px-3.5 py-2.5`}
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm</span>
                </button>
              </div>
            </form>

            <div className="flex items-center gap-2 mb-3">
              {[
                
