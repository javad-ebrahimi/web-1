// ===== متغیرهای سراسری =====
let tasks = [];
let expenses = [];
let currentYear = 0;   // سال شمسی
let currentMonth = 0;  // ماه شمسی (0 = فروردین)
let selectedDate = null; // تاریخ به صورت "YYYY-MM-DD" میلادی (برای هماهنگی با ذخیره‌سازی)

const weekdays = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
const shamsiMonths = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];

// ===== المان‌ها =====
const monthLabel = document.getElementById("monthLabel");
const calendarGrid = document.getElementById("calendarGrid");
const dayInfo = document.getElementById("dayInfo");

// ===== توابع کمکی برای تقویم شمسی =====

// تبدیل تاریخ میلادی به اجزای شمسی
function getShamsiParts(date) {
    const fmt = new Intl.DateTimeFormat('en-US-u-ca-persian', {
        year: 'numeric', month: 'numeric', day: 'numeric'
    });
    const parts = fmt.formatToParts(date);
    const result = {};
    parts.forEach(p => { if (p.type !== 'literal') result[p.type] = parseInt(p.value); });
    return result; // { year, month, day }
}

// تبدیل سال/ماه/روز شمسی به Date میلادی (با استفاده از یک تاریخ مرجع)
function shamsiToDate(jy, jm, jd) {
    // یک تخمین اولیه می‌زنیم و بعد با فرمت‌کردن دقیق می‌کنیم
    let guess = new Date(jy + 621, jm - 1, jd);
    // تصحیح: اگر شمسیِ guess با ورودی فرق داشت، اختلاف روز را جبران می‌کنیم
    for (let i = 0; i < 5; i++) {
        const parts = getShamsiParts(guess);
        const diff = (jy - parts.year) * 365 + (jm - parts.month) * 30 + (jd - parts.day);
        if (diff === 0) break;
        guess.setDate(guess.getDate() + diff);
    }
    return guess;
}

// تعداد روزهای یک ماه شمسی
function getShamsiDaysInMonth(jy, jm) {
    if (jm <= 6) return 31;
    if (jm <= 11) return 30;
    // اسفند: بررسی کبیسه
    const d1 = shamsiToDate(jy, 12, 1);
    const d2 = shamsiToDate(jy + 1, 1, 1);
    return Math.round((d2 - d1) / 86400000);
}

// روز هفته اول ماه شمسی (0 = شنبه)
function getShamsiFirstDayOfWeek(jy, jm) {
    const date = shamsiToDate(jy, jm, 1);
    let day = date.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
    return (day + 1) % 7; // تبدیل به 0=Sat, 1=Sun, ..., 6=Fri
}

// ===== توابع تقویم =====
function renderCalendar() {
    calendarGrid.innerHTML = "";

    // عنوان ماه و سال شمسی
    monthLabel.textContent = `${shamsiMonths[currentMonth]} ${currentYear}`;

    const daysInMonth = getShamsiDaysInMonth(currentYear, currentMonth + 1);
    const startOffset = getShamsiFirstDayOfWeek(currentYear, currentMonth + 1);

    // سرصفحه روزهای هفته
    const weekdaysRow = document.createElement("div");
    weekdaysRow.className = "calendar-weekdays";
    weekdaysRow.style.gridColumn = "1 / -1";
    weekdays.forEach(function(day) {
        const wd = document.createElement("div");
        wd.className = "calendar-weekday";
        wd.textContent = day;
        weekdaysRow.appendChild(wd);
    });
    calendarGrid.appendChild(weekdaysRow);

    // فضای خالی
    for (let i = 0; i < startOffset; i++) {
        const empty = document.createElement("button");
        empty.className = "calendar-day empty";
        empty.disabled = true;
        calendarGrid.appendChild(empty);
    }

    // روزها
    for (let day = 1; day <= daysInMonth; day++) {
        const btn = document.createElement("button");
        btn.className = "calendar-day";

        const dayNum = document.createElement("span");
        dayNum.textContent = day;
        btn.appendChild(dayNum);

        // تاریخ میلادی متناظر برای تطبیق با tasks/expenses
        const gDate = shamsiToDate(currentYear, currentMonth + 1, day);
        const dateStr = `${gDate.getFullYear()}-${String(gDate.getMonth() + 1).padStart(2, "0")}-${String(gDate.getDate()).padStart(2, "0")}`;

        // امروز
        const todayParts = getShamsiParts(new Date());
        if (currentYear === todayParts.year && currentMonth + 1 === todayParts.month && day === todayParts.day) {
            btn.classList.add("today");
        }
        if (dateStr === selectedDate) btn.classList.add("selected");

        // نقطه‌ها
        const dayTasks = tasks.filter(t => t.date === dateStr);
        const dayExpenses = expenses.filter(e => e.date === dateStr);

        if (dayTasks.length > 0 || dayExpenses.length > 0) {
            const dots = document.createElement("div");
            dots.className = "dot";
            if (dayTasks.length > 0) {
                const dot = document.createElement("span");
                dot.className = "dot-task";
                dots.appendChild(dot);
            }
            if (dayExpenses.length > 0) {
                const dot = document.createElement("span");
                dot.className = "dot-expense";
                dots.appendChild(dot);
            }
            btn.appendChild(dots);
        }

        btn.addEventListener("click", function() {
            selectedDate = dateStr;
            renderCalendar();
            showDayInfo(dateStr);
        });

        calendarGrid.appendChild(btn);
    }
}

function showDayInfo(dateStr) {
    const dayTasks = tasks.filter(t => t.date === dateStr);
    const dayExpenses = expenses.filter(e => e.date === dateStr);

    // نمایش تاریخ شمسی
    const gDate = new Date(dateStr + "T00:00:00");
    const parts = getShamsiParts(gDate);
    const persianDate = `${parts.day} ${shamsiMonths[parts.month - 1]} ${parts.year}`;

    let html = `<div class="day-info-title">${persianDate}</div>`;

    if (dayTasks.length === 0 && dayExpenses.length === 0) {
        html += `<div style="text-align:center; color:#aaa; padding:20px;">این روز خالی است</div>`;
        dayInfo.innerHTML = html;
        return;
    }

    if (dayTasks.length > 0) {
        html += `<div style="margin-bottom: 15px;">`;
        html += `<h4 style="font-size: 13px; margin-bottom: 8px; color: #888;">📋 کارها (${dayTasks.length})</h4>`;
        html += `<ul class="day-info-list">`;
        dayTasks.forEach(function(task) {
            html += `<li class="${task.done ? 'done' : ''}">
                <span>${task.done ? "☑" : "☐"}</span>
                <span>${task.text}</span>
            </li>`;
        });
        html += `</ul></div>`;
    }

    if (dayExpenses.length > 0) {
        let total = 0;
        html += `<div>`;
        html += `<h4 style="font-size: 13px; margin-bottom: 8px; color: #888;">💰 هزینه‌ها (${dayExpenses.length})</h4>`;
        html += `<ul class="day-info-list">`;
        dayExpenses.forEach(function(exp) {
            total += exp.amount;
            html += `<li>
                <span>💵</span>
                <span>${exp.desc}</span>
                <span class="expense-amount" style="margin-right:auto;">${formatNumber(exp.amount)} ریال</span>
            </li>`;
        });
        html += `</ul>`;
        html += `<div class="day-info-total"><span>جمع:</span><span>${formatNumber(total)} ریال</span></div>`;
        html += `</div>`;
    }

    dayInfo.innerHTML = html;
}

// ===== شروع نهایی =====
document.addEventListener("DOMContentLoaded", function() {
    tasks = JSON.parse(localStorage.getItem("tasks")) || [];
    expenses = JSON.parse(localStorage.getItem("expenses")) || [];

    if (typeof initThemeAndSidebar === 'function') initThemeAndSidebar();

    // شروع از ماه جاری شمسی
    const todayParts = getShamsiParts(new Date());
    currentYear = todayParts.year;
    currentMonth = todayParts.month - 1; // 0-based

    renderCalendar();

    document.getElementById("prevMonthBtn").addEventListener("click", function() {
        currentMonth--;
        if (currentMonth < 0) { currentMonth = 11; currentYear--; }
        renderCalendar();
    });

    document.getElementById("nextMonthBtn").addEventListener("click", function() {
        currentMonth++;
        if (currentMonth > 11) { currentMonth = 0; currentYear++; }
        renderCalendar();
    });
});