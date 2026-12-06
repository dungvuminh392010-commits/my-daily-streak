import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  CheckCircle2,
  Circle,
  Flame,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
} from "lucide-react";

const STORAGE_KEY = "my_daily_streak_simple_v1";

const DEFAULT_HABITS = [
  { id: "h1", title: "Học bài & ôn tập mỗi ngày", xp: 30 },
  { id: "h2", title: "Vận động / thể thao 20 phút", xp: 25 },
  { id: "h3", title: "Đọc sách / nghe nhạc thư giãn", xp: 20 },
];

function getTodayKey(offsetDays = 0) {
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
  const [lastStreakDate, setLastStreakDate] = useState(null);
  const [xp, setXp] = useState(0);
  const [newHabitTitle, setNewHabitTitle] = useState("");
  const [newHabitXp, setNewHabitXp] = useState(25);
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
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Bỏ qua lỗi đăng ký SW trên môi trường không hỗ trợ
    });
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
      if (parsed.lastStreakDate) setLastStreakDate(parsed.lastStreakDate);
      if (typeof parsed.xp === "number") setXp(parsed.xp);
    } catch {
      // Bỏ qua lỗi đọc dữ liệu cũ
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ habits, completions, streak, lastStreakDate, xp })
      );
    } catch {
      // Bỏ qua lỗi lưu trữ
    }
  }, [habits, completions, streak, lastStreakDate, xp]);

  const todayKey = getTodayKey(0);
  const yesterdayKey = getTodayKey(-1);

  const completedTodayIds = completions[todayKey] || [];
  const completedCount = completedTodayIds.length;
  const totalCount = habits.length;
  const progressPercent =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const level = useMemo(() => Math.floor(xp / 100) + 1, [xp]);
  const levelProgress = xp % 100;

  const toggleHabit = (habit) => {
    const isDone = completedTodayIds.includes(habit.id);
    const nextIds = isDone
      ? completedTodayIds.filter((id) => id !== habit.id)
      : [...completedTodayIds, habit.id];

    const deltaXp = isDone ? -habit.xp : habit.xp;
    const allDoneNow = totalCount > 0 && nextIds.length === totalCount;
    const wasAllDoneBefore = totalCount > 0 && completedCount === totalCount;

    let nextStreak = streak;
    let nextLastDate = lastStreakDate;

    if (allDoneNow && !wasAllDoneBefore) {
      nextStreak =
        lastStreakDate === yesterdayKey ? streak + 1 : Math.max(1, streak + 1);
      nextLastDate = todayKey;
      showToast(`Trọn vẹn hôm nay! Chuỗi ${nextStreak} ngày 🔥`);
    } else if (!allDoneNow && wasAllDoneBefore && lastStreakDate === todayKey) {
      nextStreak = Math.max(0, streak - 1);
      nextLastDate = yesterdayKey;
    } else if (!isDone) {
      showToast(`+${habit.xp} XP`);
    }

    setCompletions((prev) => ({ ...prev, [todayKey]: nextIds }));
    setXp((prev) => Math.max(0, prev + deltaXp));
    setStreak(nextStreak);
    setLastStreakDate(nextLastDate);
  };

  const handleAddHabit = (e) => {
    e.preventDefault();
    const title = newHabitTitle.trim();
    if (!title) return;
    setHabits((prev) => [
      ...prev,
      { id: `h_${Date.now()}`, title, xp: Number(newHabitXp) || 20 },
    ]);
    setNewHabitTitle("");
    setNewHabitXp(25);
    showToast("Đã thêm thói quen mới");
  };

  const handleDeleteHabit = (id) => {
    setHabits((prev) => prev.filter((h) => h.id !== id));
    setCompletions((prev) => ({
      ...prev,
      [todayKey]: (prev[todayKey] || []).filter((doneId) => doneId !== id),
    }));
    showToast("Đã xóa thói quen");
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
    showToast("Đã đặt lại hôm nay");
  };

  const triggerTestNotification = async (currentStreak, doneCount, allCount) => {
    const bodyText = `Chuỗi ${currentStreak} ngày • Hôm nay hoàn thành ${doneCount}/${allCount} mục tiêu.`;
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
        showToast("Thông báo đang bị chặn trong cài đặt trình duyệt");
        return;
      }

      const result = await Notification.requestPermission();
      setNotifPermission(result);
      if (result === "granted") {
        await triggerTestNotification(streak, completedCount, totalCount);
        showToast("Đã bật nhắc nhở thành công!");
      } else {
        showToast("Bạn chưa cấp quyền thông báo");
      }
    } catch {
      showToast("Không thể gửi thông báo lúc này");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-12">
      <div className="mx-auto max-w-md px-4 pt-6">
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 border border-sky-400/30 px-3 py-1 text-xs font-semibold text-sky-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>PWA DAILY STREAK</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white mt-2">
              MY DAILY STREAK
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">Ngày {todayKey}</p>
          </div>

          <button
            type="button"
            onClick={handleReminderClick}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 px-3 py-2.5 text-xs font-semibold text-slate-200 shrink-0"
          >
            <Bell className="w-4 h-4 text-sky-400" />
            <span>{notifPermission === "granted" ? "Nhắc ngay" : "Nhắc nhở"}</span>
          </button>
        </div>

        {toast && (
          <div className="mb-4 rounded-xl bg-sky-500/15 border border-sky-400/30 px-3.5 py-2 text-center text-xs font-semibold text-sky-200">
            {toast}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
            <div className="flex items-center justify-between text-amber-400 mb-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Chuỗi ngày
              </span>
              <Flame className="w-5 h-5" />
            </div>
            <div className="text-3xl font-black text-white">
              {streak} <span className="text-sm font-normal text-slate-400">ngày</span>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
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

        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 mb-5">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="font-semibold text-slate-200">Tiến độ hôm nay</span>
            <span className="font-bold text-sky-400">
              {completedCount}/{totalCount} ({progressPercent}%)
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <form
          onSubmit={handleAddHabit}
          className="rounded-2xl bg-slate-900 border border-slate-800 p-3.5 mb-5 flex flex-col gap-2.5"
        >
          <input
            type="text"
            value={newHabitTitle}
            onChange={(e) => setNewHabitTitle(e.target.value)}
            placeholder="Thêm thói quen mới..."
            className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
          />
          <div className="flex items-center justify-between gap-2">
            <select
              value={newHabitXp}
              onChange={(e) => setNewHabitXp(Number(e.target.value))}
              className="rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200"
            >
              <option value={15}>+15 XP</option>
              <option value={25}>+25 XP</option>
              <option value={40}>+40 XP</option>
              <option value={50}>+50 XP</option>
            </select>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs px-4 py-2.5"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm mới</span>
            </button>
          </div>
        </form>

        <div className="space-y-2.5">
          {habits.map((habit) => {
            const done = completedTodayIds.includes(habit.id);
            return (
              <div
                key={habit.id}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                  done
                    ? "bg-emerald-950/25 border-emerald-500/30"
                    : "bg-slate-900 border-slate-800"
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleHabit(habit)}
                  className="flex items-center gap-3 text-left flex-1 min-w-0"
                >
                  {done ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                  ) : (
                    <Circle className="w-6 h-6 text-slate-500 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-semibold truncate ${
                        done ? "line-through text-slate-400" : "text-white"
                      }`}
                    >
                      {habit.title}
                    </div>
                    <div className="text-xs text-emerald-400 font-medium">
                      +{habit.xp} XP
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteHabit(habit.id)}
                  className="p-2 text-slate-500 hover:text-rose-400 rounded-lg"
                  aria-label="Xóa thói quen"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>

        {completedCount > 0 && (
          <button
            type="button"
            onClick={handleResetToday}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900 py-2.5 text-xs font-medium text-slate-400"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Đặt lại trạng thái hôm nay</span>
          </button>
        )}
      </div>
    </div>
  );
      }
