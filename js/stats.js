// ═══════════════════════════════════════════════
// ═══════ صفحه آمار و دستاوردها ═══════
// ═══════════════════════════════════════════════

let expensesWeekChart = null;
let tasksWeekChart = null;
let tasksData = [];
let expensesData = [];

// فیلترهای نمودار
let expensesFilter = "week";
let tasksFilter = "week";

const ALL_ACHIEVEMENTS = [
    { id: "first_task", icon: "🎯", title: "اولین قدم", desc: "اولین کارت رو ثبت کردی!", check: (s) => s.totalTasks >= 1 },
    { id: "first_task_done", icon: "✅", title: "کارآفرین", desc: "اولین کارت رو انجام دادی!", check: (s) => s.tasksDone >= 1 },
    { id: "ten_tasks", icon: "📋", title: "کاربلد", desc: "۱۰ کار انجام دادی!", check: (s) => s.tasksDone >= 10 },
    { id: "fifty_tasks", icon: "🔥", title: "ماشین انجام کار", desc: "۵۰ کار انجام دادی!", check: (s) => s.tasksDone >= 50 },
    { id: "streak_3", icon: "🔥", title: "گرم شدن", desc: "۳ روز پشت‌سرهم فعال بودی!", check: (s) => s.streak >= 3 },
    { id: "streak_7", icon: "🌟", title: "هفته طلایی", desc: "۷ روز پشت‌سرهم فعال بودی!", check: (s) => s.streak >= 7 },
    { id: "streak_30", icon: "👑", title: "سلطان استریک", desc: "۳۰ روز پشت‌سرهم فعال بودی!", check: (s) => s.streak >= 30 },
    { id: "first_expense", icon: "💰", title: "حسابدار", desc: "اولین هزینه‌ت رو ثبت کردی!", check: (s) => s.totalExpenses >= 1 },
    { id: "ten_expenses", icon: "📊", title: "مدیر مالی", desc: "۱۰ هزینه ثبت کردی!", check: (s) => s.totalExpenses >= 10 },
    { id: "first_note", icon: "📝", title: "نویسنده", desc: "اولین یادداشتت رو نوشتی!", check: (s) => s.totalNotes >= 1 },
    { id: "five_notes", icon: "✍️", title: "خوش‌قلم", desc: "۵ یادداشت نوشتی!", check: (s) => s.totalNotes >= 5 },
    { id: "first_goal", icon: "🎯", title: "رؤیاپرداز", desc: "اولین هدفت رو تعریف کردی!", check: (s) => s.totalGoals >= 1 },
    { id: "completed_goal", icon: "🏆", title: "رؤیا به واقعیت", desc: "یکی از اهدافت رو تکمیل کردی!", check: (s) => s.completedGoals >= 1 },
    { id: "budget_set", icon: "🎯", title: "برنامه‌ریز", desc: "بودجه ماهانه‌ت رو تنظیم کردی!", check: (s) => s.budgetSet },
    { id: "under_budget", icon: "🏅", title: "صبور و منظم", desc: "زیر بودجه موندی!", check: (s) => s.underBudget },
    { id: "all_rounder", icon: "⭐", title: "همه‌فن‌حریف", desc: "از هر بخش اپ استفاده کردی!", check: (s) => s.totalTasks >= 1 && s.totalExpenses >= 1 && s.totalNotes >= 1 && s.totalGoals >= 1 }
];

// ===== محاسبه آمار =====
function getUserStats() {
    const tasks = JSON.parse(localStorage.getItem("tasks")) || [];
    const expenses = JSON.parse(localStorage.getItem("expenses")) || [];
    const notes = JSON.parse(localStorage.getItem("notes")) || [];
    const goals = JSON.parse(localStorage.getItem("goals")) || [];
    const budget = Number(localStorage.getItem("budget")) || 0;

    const tasksDone = tasks.filter(t => t.done).length;
    const completedGoals = goals.filter(g => g.current >= g.target).length;

    let streak = 0;
    let checkDate = getTodayString();
    for (let i = 0; i < 365; i++) {
        const dayTasks = tasks.filter(t => t.date === checkDate);
        const dayDone = dayTasks.filter(t => t.done).length;
        if (dayTasks.length > 0 && dayDone === 0) break;
        if (dayDone > 0) streak++;
        checkDate = addDays(checkDate, -1);
    }

    const now = new Date();
    const shamsiNow = getShamsiParts(now);
    const range = getShamsiMonthRange(shamsiNow.year, shamsiNow.month);
    const monthExpenses = expenses.filter(e => e.date >= range.start && e.date <= range.end);
    const monthSpent = monthExpenses.reduce((s, e) => s + e.amount, 0);
    const underBudget = budget > 0 && monthSpent <= budget;

    return {
        totalTasks: tasks.length,
        tasksDone: tasksDone,
        streak: streak,
        totalExpenses: expenses.length,
        totalNotes: notes.length,
        totalGoals: goals.length,
        completedGoals: completedGoals,
        budgetSet: budget > 0,
        underBudget: underBudget
    };
}

// ===== دستاوردها =====
function getUnlockedAchievements() {
    return JSON.parse(localStorage.getItem("unlockedAchievements")) || [];
}

function unlockAchievement(id) {
    const unlocked = getUnlockedAchievements();
    if (!unlocked.includes(id)) {
        unlocked.push(id);
        localStorage.setItem("unlockedAchievements", JSON.stringify(unlocked));
        return true;
    }
    return false;
}

function checkAchievements() {
    const stats = getUserStats();
    ALL_ACHIEVEMENTS.forEach(function(ach) {
        if (ach.check(stats)) {
            const isNew = unlockAchievement(ach.id);
            if (isNew) showAchievementToast(ach);
        }
    });
}

function showAchievementToast(achievement) {
    const oldToast = document.querySelector(".achievement-toast");
    if (oldToast) oldToast.remove();

    const toast = document.createElement("div");
    toast.className = "achievement-toast";
    toast.innerHTML = `
        <div class="toast-icon">${achievement.icon}</div>
        <div class="toast-content">
            <div class="toast-label">🏆 دستاورد جدید!</div>
            <div class="toast-title">${achievement.title}</div>
            <div class="toast-desc">${achievement.desc}</div>
        </div>
    `;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add("show"), 100);
    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 500);
    }, 5000);
}

// ===== نمایش صفحه آمار =====
function renderStatsPage() {
    const stats = getUserStats();
    const unlocked = getUnlockedAchievements();

    document.getElementById("statTasksDone").textContent = formatNumber(stats.tasksDone);
    document.getElementById("statStreak").textContent = formatNumber(stats.streak) + " روز";
    document.getElementById("statExpenses").textContent = formatNumber(stats.totalExpenses);
    document.getElementById("statGoalsDone").textContent = formatNumber(stats.completedGoals);

    const overallPercent = Math.round((unlocked.length / ALL_ACHIEVEMENTS.length) * 100);
    document.getElementById("overallSub").textContent = `${formatNumber(unlocked.length)} از ${formatNumber(ALL_ACHIEVEMENTS.length)} نشان`;
    document.getElementById("overallPercent").textContent = formatNumber(overallPercent) + "٪";
    document.getElementById("overallFill").style.width = overallPercent + "%";

    const list = document.getElementById("achievementsList");
    list.innerHTML = "";

    ALL_ACHIEVEMENTS.forEach(function(ach) {
        const isUnlocked = unlocked.includes(ach.id);
        const card = document.createElement("div");
        card.className = "achievement-card " + (isUnlocked ? "unlocked" : "locked");
        card.innerHTML = `
            <span class="achievement-icon">${ach.icon}</span>
            <div class="achievement-title">${ach.title}</div>
            <div class="achievement-desc">${ach.desc}</div>
        `;
        list.appendChild(card);
    });
}

// ===== نمودار هزینه (با فیلتر شمسی) =====
function renderExpensesWeekChart() {
    const canvas = document.getElementById("expensesWeekChart");
    if (!canvas || typeof Chart === "undefined") return;

    const now = new Date();
    let labels = [];
    let data = [];

    if (expensesFilter === "week") {
        for (let i = 6; i >= 0; i--) {
            const d = new Date(now);
            d.setDate(d.getDate() - i);
            const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
            labels.push(d.toLocaleDateString("fa-IR", { weekday: "short" }));
            data.push(expensesData.filter(e => e.date === dateStr).reduce((s, e) => s + e.amount, 0));
        }
        document.getElementById("expensesChartSub").textContent = "۷ روز اخیر";
    } else if (expensesFilter === "month") {
        const shamsiNow = getShamsiParts(now);
        const daysInMonth = getShamsiDaysInMonth(shamsiNow.year, shamsiNow.month);
        const step = Math.ceil(daysInMonth / 10);
        for (let day = 1; day <= daysInMonth; day += step) {
            let total = 0;
            for (let j = 0; j < step && day + j <= daysInMonth; j++) {
                const ds = shamsiToGregorian(`${shamsiNow.year}/${String(shamsiNow.month).padStart(2, "0")}/${String(day + j).padStart(2, "0")}`);
                total += expensesData.filter(e => e.date === ds).reduce((s, e) => s + e.amount, 0);
            }
            labels.push(`${day} ${shamsiMonths[shamsiNow.month - 1]}`);
            data.push(total);
        }
        document.getElementById("expensesChartSub").textContent = "این ماه (شمسی)";
    } else {
        const months = {};
        expensesData.forEach(e => {
            const d = new Date(e.date + "T00:00:00");
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
            months[key] = (months[key] || 0) + e.amount;
        });
        const sortedKeys = Object.keys(months).sort().slice(-6);
        sortedKeys.forEach(key => {
            const [y, m] = key.split("-");
            const d = new Date(parseInt(y), parseInt(m) - 1, 1);
            labels.push(d.toLocaleDateString("fa-IR", { year: "2-digit", month: "short" }));
            data.push(months[key]);
        });
        document.getElementById("expensesChartSub").textContent = "۶ ماه اخیر";
    }

    const ctx = canvas.getContext("2d");
    const gradient = ctx.createLinearGradient(0, 0, 0, 220);
    gradient.addColorStop(0, "rgba(52, 199, 89, 0.4)");
    gradient.addColorStop(1, "rgba(52, 199, 89, 0.02)");

    if (expensesWeekChart) expensesWeekChart.destroy();
    expensesWeekChart = new Chart(canvas, {
        type: "line",
        data: {
            labels: labels,
            datasets: [{
                label: "هزینه",
                data: data,
                borderColor: "#34c759",
                backgroundColor: gradient,
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointBackgroundColor: "#34c759",
                pointBorderColor: "#fff",
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: { label: ctx => ctx.parsed.y.toLocaleString("fa-IR") + " ریال" },
                    bodyFont: { family: "Vazirmatn" }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        font: { family: "Vazirmatn", size: 10 },
                        callback: v => v >= 1000 ? (v / 1000).toFixed(0) + "K" : v
                    }
                },
                x: { ticks: { font: { family: "Vazirmatn", size: 10 } } }
            }
        }
    });
}

// ===== نمودار کارها (با فیلتر شمسی) =====
function renderTasksWeekChart() {
    const canvas = document.getElementById("tasksWeekChart");
    if (!canvas || typeof Chart === "undefined") return;

    const now = new Date();
    let labels = [];
    let doneData = [];
    let pendingData = [];

    if (tasksFilter === "week") {
        for (let i = 6; i >= 0; i--) {
            const d = new Date(now);
            d.setDate(d.getDate() - i);
            const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
            labels.push(d.toLocaleDateString("fa-IR", { weekday: "short" }));
            const dayTasks = tasksData.filter(t => t.date === dateStr);
            const done = dayTasks.filter(t => t.done).length;
            doneData.push(done);
            pendingData.push(dayTasks.length - done);
        }
        document.getElementById("tasksChartSub").textContent = "۷ روز اخیر";
    } else if (tasksFilter === "month") {
        const shamsiNow = getShamsiParts(now);
        const daysInMonth = getShamsiDaysInMonth(shamsiNow.year, shamsiNow.month);
        const step = Math.ceil(daysInMonth / 4);
        for (let w = 0; w < 4; w++) {
            let totalDone = 0;
            let totalPending = 0;
            for (let day = 1 + w * step; day <= Math.min((w + 1) * step, daysInMonth); day++) {
                const ds = shamsiToGregorian(`${shamsiNow.year}/${String(shamsiNow.month).padStart(2, "0")}/${String(day).padStart(2, "0")}`);
                const dayTasks = tasksData.filter(t => t.date === ds);
                totalDone += dayTasks.filter(t => t.done).length;
                totalPending += dayTasks.filter(t => !t.done).length;
            }
            labels.push(`هفته ${w + 1}`);
            doneData.push(totalDone);
            pendingData.push(totalPending);
        }
        document.getElementById("tasksChartSub").textContent = "این ماه (شمسی)";
    } else {
        const months = {};
        tasksData.forEach(t => {
            const d = new Date(t.date + "T00:00:00");
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
            if (!months[key]) months[key] = { done: 0, pending: 0 };
            if (t.done) months[key].done++;
            else months[key].pending++;
        });
        const sortedKeys = Object.keys(months).sort().slice(-6);
        sortedKeys.forEach(key => {
            const [y, m] = key.split("-");
            const d = new Date(parseInt(y), parseInt(m) - 1, 1);
            labels.push(d.toLocaleDateString("fa-IR", { year: "2-digit", month: "short" }));
            doneData.push(months[key].done);
            pendingData.push(months[key].pending);
        });
        document.getElementById("tasksChartSub").textContent = "۶ ماه اخیر";
    }

    if (tasksWeekChart) tasksWeekChart.destroy();
    tasksWeekChart = new Chart(canvas, {
        type: "bar",
        data: {
            labels: labels,
            datasets: [
                {
                    label: "انجام‌شده",
                    data: doneData,
                    backgroundColor: "#34c759",
                    borderRadius: 6,
                    borderSkipped: false
                },
                {
                    label: "باقی‌مانده",
                    data: pendingData,
                    backgroundColor: "#ff9500",
                    borderRadius: 6,
                    borderSkipped: false
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom",
                    labels: { font: { family: "Vazirmatn", size: 11 }, usePointStyle: true }
                },
                tooltip: { bodyFont: { family: "Vazirmatn" } }
            },
            scales: {
                x: { stacked: true, ticks: { font: { family: "Vazirmatn", size: 10 } } },
                y: { stacked: true, beginAtZero: true, ticks: { font: { family: "Vazirmatn", size: 10 }, stepSize: 1 } }
            }
        }
    });
}

// ===== شروع =====
document.addEventListener("DOMContentLoaded", function() {
    if (typeof initThemeAndSidebar === 'function') initThemeAndSidebar();

    tasksData = JSON.parse(localStorage.getItem("tasks")) || [];
    expensesData = JSON.parse(localStorage.getItem("expenses")) || [];

    if (document.getElementById("achievementsList")) {
        renderStatsPage();
        setTimeout(function() {
            renderExpensesWeekChart();
            renderTasksWeekChart();

            document.querySelectorAll("#expensesFilterChips .chart-filter-chip").forEach(chip => {
                chip.addEventListener("click", function() {
                    document.querySelectorAll("#expensesFilterChips .chart-filter-chip").forEach(c => c.classList.remove("active"));
                    this.classList.add("active");
                    expensesFilter = this.dataset.filter;
                    renderExpensesWeekChart();
                });
            });

            document.querySelectorAll("#tasksFilterChips .chart-filter-chip").forEach(chip => {
                chip.addEventListener("click", function() {
                    document.querySelectorAll("#tasksFilterChips .chart-filter-chip").forEach(c => c.classList.remove("active"));
                    this.classList.add("active");
                    tasksFilter = this.dataset.filter;
                    renderTasksWeekChart();
                });
            });
        }, 150);
    }
});