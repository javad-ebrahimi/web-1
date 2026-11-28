// ===== متغیرهای سراسری =====
let tasks = [];
let specificDates = [];
let activeDate = "";
let dragSrcIndex = null;

// ===== یادآور =====
let reminderInterval = null;
let notifiedTasks = {};

// ===== تقویم شمسی =====
let shamsiCalState = {
    year: 1403,
    month: 1,
    selectedDate: "",
    targetInput: null,
    targetText: null
};
const shamsiMonths = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];

// ===== المان‌ها =====
const taskInput = document.getElementById("taskInput");
const timeInput = document.getElementById("timeInput");
const reminderCheck = document.getElementById("reminderCheck");
const addBtn = document.getElementById("addBtn");
const taskList = document.getElementById("taskList");
const counter = document.getElementById("counter");
const dayPrefixEl = document.getElementById("dayPrefix");
const dateLabelEl = document.getElementById("dateLabel");
const prevDayBtn = document.getElementById("prevDayBtn");
const nextDayBtn = document.getElementById("nextDayBtn");

const todayStats = document.getElementById("todayStats");
const streakStats = document.getElementById("streakStats");
const totalStats = document.getElementById("totalStats");

const reportBtn = document.getElementById("reportBtn");
const reportModal = document.getElementById("reportModal");
const closeReportBtn = document.getElementById("closeReportBtn");
const reportBody = document.getElementById("reportBody");

const recurringBtn = document.getElementById("recurringBtn");
const recurringModal = document.getElementById("recurringModal");
const closeRecurringBtn = document.getElementById("closeRecurringBtn");
const recCancelBtn = document.getElementById("recCancelBtn");
const recSubmitBtn = document.getElementById("recSubmitBtn");
const recTitle = document.getElementById("recTitle");
const recTime = document.getElementById("recTime");
const recReminderCheck = document.getElementById("recReminderCheck");
const recRangeSection = document.getElementById("recRangeSection");
const recWeekdaysSection = document.getElementById("recWeekdaysSection");
const recSpecificSection = document.getElementById("recSpecificSection");
const recStartDate = document.getElementById("recStartDate");
const recEndDate = document.getElementById("recEndDate");
const recWeekStart = document.getElementById("recWeekStart");
const recWeekEnd = document.getElementById("recWeekEnd");
const recSpecificDate = document.getElementById("recSpecificDate");
const addSpecificDateBtn = document.getElementById("addSpecificDateBtn");
const specificDatesList = document.getElementById("specificDatesList");

// ===== کمک‌کننده‌ها =====
function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

// ===== توابع شمسی =====
function getShamsiPartsFromGregorian(gregorianStr) {
    const date = new Date(gregorianStr + "T00:00:00");
    const fmt = new Intl.DateTimeFormat('en-US-u-ca-persian', {
        year: 'numeric', month: 'numeric', day: 'numeric'
    });
    const parts = fmt.formatToParts(date);
    const result = {};
    parts.forEach(p => { if (p.type !== 'literal') result[p.type] = parseInt(p.value); });
    return result;
}

function getShamsiDaysInMonth(year, month) {
    if (month <= 6) return 31;
    if (month <= 11) return 30;
    const d1 = shamsiToGregorian(`${year}/12/01`);
    const d2 = shamsiToGregorian(`${year + 1}/01/01`);
    return Math.round((new Date(d2 + "T00:00:00") - new Date(d1 + "T00:00:00")) / 86400000);
}

function getShamsiFirstDayOfWeek(year, month) {
    const gregorian = shamsiToGregorian(`${year}/${String(month).padStart(2, "0")}/01`);
    const d = new Date(gregorian + "T00:00:00");
    return (d.getDay() + 1) % 7;
}

function shamsiToGregorian(shamsiStr) {
    if (!shamsiStr) return getTodayString();
    const parts = shamsiStr.split("/");
    if (parts.length !== 3) return getTodayString();

    const y = Number(parts[0]); const m = Number(parts[1]); const d = Number(parts[2]);
    let jy = y - 979; let jm = m - 1; let jd = d - 1;
    let j_day_no = 365 * jy + Math.floor(jy / 33) * 8 + Math.floor((jy % 33 + 3) / 4);
    for (let i = 0; i < jm; ++i) j_day_no += (i < 6) ? 31 : 30;
    j_day_no += jd;
    let g_day_no = j_day_no + 79;
    let gy = 1600 + 400 * Math.floor(g_day_no / 146097);
    g_day_no = g_day_no % 146097;
    let leap = true;
    if (g_day_no >= 36525) {
        g_day_no--; gy += 100 * Math.floor(g_day_no / 36524); g_day_no = g_day_no % 36524;
        if (g_day_no >= 365) g_day_no++; else leap = false;
    }
    gy += 4 * Math.floor(g_day_no / 1461); g_day_no %= 1461;
    if (g_day_no >= 366) { leap = false; g_day_no--; gy += Math.floor(g_day_no / 365); g_day_no = g_day_no % 365; }
    let gd = g_day_no + 1; let gm = 0;
    let g_days_in_month = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    for (let i = 0; i < 12; i++) {
        let days = (i === 1 && leap) ? 29 : g_days_in_month[i];
        if (gd <= days) { gm = i + 1; break; }
        gd -= days;
    }
    return `${gy}-${String(gm).padStart(2, "0")}-${String(gd).padStart(2, "0")}`;
}

// ===== راه‌اندازی تقویم شمسی =====
function initShamsiCalendarForTask() {
    setupShamsiPicker("recStartDateBtn", "recStartDateText", "recStartDate", "recStartCalendar");
    setupShamsiPicker("recEndDateBtn", "recEndDateText", "recEndDate", "recEndCalendar");
    setupShamsiPicker("recWeekStartBtn", "recWeekStartText", "recWeekStart", "recWeekStartCalendar");
    setupShamsiPicker("recWeekEndBtn", "recWeekEndText", "recWeekEnd", "recWeekEndCalendar");
    setupShamsiPicker("recSpecificDateBtn", "recSpecificDateText", "recSpecificDate", "recSpecificCalendar");
}

function setupShamsiPicker(btnId, textId, inputId, calendarId) {
    const btn = document.getElementById(btnId);
    const calendar = document.getElementById(calendarId);
    if (!btn || !calendar) return;

    btn.addEventListener("click", function(e) {
        e.preventDefault();
        document.querySelectorAll(".shamsi-calendar").forEach(c => {
            if (c.id !== calendarId) c.style.display = "none";
        });

        if (calendar.style.display === "none" || calendar.style.display === "") {
            const currentVal = document.getElementById(inputId).value;
            if (currentVal) {
                const parts = getShamsiPartsFromGregorian(currentVal);
                shamsiCalState.year = parts.year;
                shamsiCalState.month = parts.month;
                shamsiCalState.selectedDate = `${parts.year}/${String(parts.month).padStart(2, "0")}/${String(parts.day).padStart(2, "0")}`;
            } else {
                const now = getShamsiPartsFromGregorian(getTodayString());
                shamsiCalState.year = now.year;
                shamsiCalState.month = now.month;
                shamsiCalState.selectedDate = "";
            }
            shamsiCalState.targetInput = inputId;
            shamsiCalState.targetText = textId;
            calendar.style.display = "block";
            renderShamsiCalendarForTask(calendarId);
        } else {
            calendar.style.display = "none";
        }
    });
}

function renderShamsiCalendarForTask(calendarId) {
    const container = document.getElementById(calendarId);
    if (!container) return;

    const year = shamsiCalState.year;
    const month = shamsiCalState.month;
    const selected = shamsiCalState.selectedDate;

    const daysInMonth = getShamsiDaysInMonth(year, month);
    const firstDayOfWeek = getShamsiFirstDayOfWeek(year, month);

    let html = `
        <div class="shamsi-header">
            <button type="button" class="prevShamsiMonth">▶</button>
            <div class="shamsi-month-year">${shamsiMonths[month - 1]} ${year}</div>
            <button type="button" class="nextShamsiMonth">◀</button>
        </div>
        <div class="shamsi-weekdays">
            <span>ش</span><span>ی</span><span>د</span><span>س</span><span>چ</span><span>پ</span><span>ج</span>
        </div>
        <div class="shamsi-days">
    `;

    for (let i = 0; i < firstDayOfWeek; i++) html += `<div class="shamsi-day empty"></div>`;

    for (let d = 1; d <= daysInMonth; d++) {
        const dStr = String(d).padStart(2, "0");
        const mStr = String(month).padStart(2, "0");
        const dateStr = `${year}/${mStr}/${dStr}`;
        const isSelected = dateStr === selected ? "selected" : "";
        html += `<button type="button" class="shamsi-day ${isSelected}" data-date="${dateStr}">${d}</button>`;
    }

    html += `</div>`;
    container.innerHTML = html;

    container.querySelector(".prevShamsiMonth").addEventListener("click", function(e) {
        e.preventDefault();
        shamsiCalState.month--;
        if (shamsiCalState.month < 1) { shamsiCalState.month = 12; shamsiCalState.year--; }
        renderShamsiCalendarForTask(calendarId);
    });

    container.querySelector(".nextShamsiMonth").addEventListener("click", function(e) {
        e.preventDefault();
        shamsiCalState.month++;
        if (shamsiCalState.month > 12) { shamsiCalState.month = 1; shamsiCalState.year++; }
        renderShamsiCalendarForTask(calendarId);
    });

    container.querySelectorAll(".shamsi-day:not(.empty)").forEach(function(btn) {
        btn.addEventListener("click", function(e) {
            e.preventDefault();
            const selectedShamsi = this.dataset.date;
            const gregorian = shamsiToGregorian(selectedShamsi);
            document.getElementById(shamsiCalState.targetInput).value = gregorian;
            const parts = selectedShamsi.split("/");
            const m = Number(parts[1]);
            const d = Number(parts[2]);
            document.getElementById(shamsiCalState.targetText).textContent = `${d} ${shamsiMonths[m - 1]} ${parts[0]}`;
            container.style.display = "none";
        });
    });
}

// ===== توابع اصلی =====
function updateDateLabel() {
    const today = getTodayString();

    if (activeDate === today) dayPrefixEl.textContent = "امروز";
    else if (activeDate === addDays(today, -1)) dayPrefixEl.textContent = "دیروز";
    else if (activeDate === addDays(today, 1)) dayPrefixEl.textContent = "فردا";
    else dayPrefixEl.textContent = "تاریخ";

    const persianDate = new Date(activeDate + "T00:00:00").toLocaleDateString("fa-IR", {
        weekday: "long", month: "long", day: "numeric"
    });

    dateLabelEl.textContent = persianDate;
}

function showTasks() {
    const dayTasks = tasks.filter(t => t.date === activeDate);
    taskList.innerHTML = "";

    if (dayTasks.length === 0) {
        taskList.innerHTML = "<li style='text-align:center; color:#aaa; padding:20px;'>برای این روز کاری نیست</li>";
        counter.textContent = "۰ کار";
        updateStats();
        return;
    }

    dayTasks.sort((a, b) => (a.order || 0) - (b.order || 0));

    dayTasks.forEach(function(task) {
        const index = tasks.indexOf(task);
        const li = document.createElement("li");
        li.className = "task-item";
        if (task.done) li.classList.add("done");
        li.draggable = true;
        li.dataset.index = index;

        li.innerHTML = `
            <span class="drag-handle" title="جابجایی">☰</span>
            <input type="checkbox" ${task.done ? "checked" : ""} onchange="toggleTask(${index})">
            <div class="task-body">
                <span class="task-text">${escapeHtml(task.text)}</span>
                ${task.time ? `<span class="task-meta">⏰ ${task.time}</span>` : ""}
                ${task.reminder ? `<span class="task-reminder-badge">🔔</span>` : ""}
            </div>
            <button class="edit-btn" onclick="editTask(${index})">✎</button>
            <button class="delete-btn" onclick="deleteTask(${index})">✕</button>
        `;

        li.addEventListener("dragstart", handleDragStart);
        li.addEventListener("dragover", handleDragOver);
        li.addEventListener("drop", handleDrop);
        li.addEventListener("dragend", handleDragEnd);

        taskList.appendChild(li);
    });

    const doneCount = dayTasks.filter(t => t.done).length;
    counter.textContent = `${formatNumber(doneCount)} از ${formatNumber(dayTasks.length)} انجام شده`;
    updateStats();
}

function updateStats() {
    const today = getTodayString();
    const todayTasks = tasks.filter(t => t.date === today);
    const todayDone = todayTasks.filter(t => t.done).length;
    const todayTotal = todayTasks.length;
    const todayPercent = todayTotal === 0 ? 0 : Math.round((todayDone / todayTotal) * 100);

    todayStats.textContent = `${formatNumber(todayDone)} از ${formatNumber(todayTotal)} انجام شده (${formatNumber(todayPercent)}٪)`;

    const streak = calculateStreak();
    if (streak === 0) streakStats.textContent = "شروع کن! 💪";
    else if (streak === 1) streakStats.textContent = "۱ روز";
    else streakStats.textContent = `${formatNumber(streak)} روز`;

    const totalAll = tasks.length;
    const doneAll = tasks.filter(t => t.done).length;
    totalStats.textContent = `${formatNumber(doneAll)} از ${formatNumber(totalAll)} کار`;
}

function calculateStreak() {
    if (tasks.length === 0) return 0;
    let streak = 0;
    let checkDate = getTodayString();
    for (let i = 0; i < 365; i++) {
        const dayTasks = tasks.filter(t => t.date === checkDate);
        const dayDone = dayTasks.filter(t => t.done).length;
        if (dayTasks.length > 0 && dayDone === 0) break;
        if (dayDone > 0) streak++;
        checkDate = addDays(checkDate, -1);
    }
    return streak;
}

function addTask() {
    const text = taskInput.value.trim();
    if (text === "") { alert("لطفاً یک کار بنویس"); return; }

    const time = timeInput.value;
    const wantReminder = reminderCheck.checked;

    if (wantReminder && !time) {
        alert("برای یادآور، لطفاً ساعت کار را هم وارد کن");
        return;
    }

    const dayTasks = tasks.filter(t => t.date === activeDate);
    const maxOrder = dayTasks.length > 0 ? Math.max(...dayTasks.map(t => t.order || 0)) + 1 : 0;

    tasks.push({
        text: text,
        done: false,
        date: activeDate,
        time: time,
        order: maxOrder,
        reminder: wantReminder
    });

    taskInput.value = "";
    timeInput.value = "";
    reminderCheck.checked = false;

    saveTasks();
    showTasks();
    initReminders();

    if (wantReminder) {
        alert(`✅ کار ثبت شد و یادآور برای ساعت ${time} تنظیم شد`);
    }
}

window.toggleTask = function(index) {
    tasks[index].done = !tasks[index].done;
    saveTasks(); 
    showTasks();
}

window.deleteTask = function(index) {
    if (!confirm("این کار حذف بشه؟")) return;
    tasks.splice(index, 1);
    saveTasks(); 
    showTasks();
}

window.editTask = function(index) {
    const task = tasks[index];
    if (!task) return;

    const newText = prompt("متن کار را ویرایش کن:", task.text);
    if (newText === null) return;
    if (newText.trim() === "") { alert("متن کار نمی‌تواند خالی باشد"); return; }

    const newTime = prompt("ساعت (خالی = بدون ساعت):", task.time || "");
    if (newTime === null) return;

    const wantReminder = confirm("یادآور برای این کار فعال باشد؟");

    if (wantReminder && !newTime.trim()) {
        alert("برای یادآور، ساعت الزامی است");
        return;
    }

    tasks[index].text = newText.trim();
    tasks[index].time = newTime.trim();
    tasks[index].reminder = wantReminder && newTime.trim() !== "";
    saveTasks();
    showTasks();
    initReminders();
};

// ===== Drag & Drop =====
function handleDragStart(e) {
    dragSrcIndex = Number(this.dataset.index);
    this.classList.add("dragging");
    e.dataTransfer.effectAllowed = "move";
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    return false;
}

function handleDrop(e) {
    e.preventDefault();
    const destIndex = Number(this.dataset.index);
    if (dragSrcIndex === null || dragSrcIndex === destIndex) return;

    const draggedTask = tasks[dragSrcIndex];
    tasks.splice(dragSrcIndex, 1);
    tasks.splice(destIndex, 0, draggedTask);

    const dayTasks = tasks.filter(t => t.date === activeDate);
    dayTasks.forEach((t, i) => { t.order = i; });

    saveTasks();
    showTasks();
}

function handleDragEnd(e) {
    this.classList.remove("dragging");
    dragSrcIndex = null;
}

function saveTasks() {
    localStorage.setItem("tasks", JSON.stringify(tasks));
    if (typeof checkAchievements === 'function') {
        setTimeout(checkAchievements, 100);
    }
}

// ===== یادآور =====
function initReminders() {
    if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission();
    }

    const lastReset = localStorage.getItem("lastReminderReset");
    const today = getTodayString();
    if (lastReset !== today) {
        notifiedTasks = {};
        localStorage.setItem("lastReminderReset", today);
    }

    if (reminderInterval) clearInterval(reminderInterval);
    reminderInterval = setInterval(checkReminders, 30000);

    checkReminders();
}

function checkReminders() {
    if (!("Notification" in window) || Notification.permission !== "granted") return;

    const now = new Date();
    const today = getTodayString();
    const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    tasks.forEach(function(task) {
        if (!task.time) return;
        if (task.done) return;
        if (task.date !== today) return;
        if (!task.reminder) return;

        const taskKey = task.id || (task.text + task.time);
        if (notifiedTasks[taskKey]) return;
        if (task.time !== currentTime) return;

        showReminderNotification(task);
        notifiedTasks[taskKey] = true;
    });
}

function showReminderNotification(task) {
    const title = "🔔 یادآوری کار";
    const body = `⏰ ${task.time} — ${task.text}`;

    try {
        const notif = new Notification(title, {
            body: body,
            icon: "icon-192.png",
            badge: "icon-192.png",
            tag: task.id || task.text,
            requireInteraction: true,
            dir: "rtl",
            lang: "fa"
        });

        notif.onclick = function() {
            window.focus();
            notif.close();
        };
    } catch (e) {
        alert(`🔔 یادآوری: ${task.text} (ساعت ${task.time})`);
    }
}

// ===== گزارش ماهانه =====
function showMonthlyReport() {
    const refDate = new Date(activeDate + "T00:00:00");
    const year = refDate.getFullYear();
    const month = refDate.getMonth();

    const monthTasks = tasks.filter(function(task) {
        const t = new Date(task.date + "T00:00:00");
        return t.getFullYear() === year && t.getMonth() === month;
    });

    const total = monthTasks.length;
    const done = monthTasks.filter(t => t.done).length;
    const pending = total - done;
    const percent = total === 0 ? 0 : Math.round((done / total) * 100);
    const monthName = refDate.toLocaleDateString("fa-IR", { year: "numeric", month: "long" });

    let html = `<h3 style="margin-top:0; text-align:center; color:#0071e3; font-size:18px;">${monthName}</h3>`;

    if (total === 0) {
        html += `<p style="text-align:center; color:#aaa;">این ماه هیچ کاری ثبت نشده</p>`;
        reportBody.innerHTML = html;
        return;
    }

    html += `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:20px;">
            <div style="background:#f5f5f7; padding:15px; border-radius:10px; text-align:center;"><div style="font-size:20px; font-weight:bold; color:#0071e3;">${formatNumber(total)}</div><div style="font-size:12px; color:#888;">کل کارها</div></div>
            <div style="background:#f5f5f7; padding:15px; border-radius:10px; text-align:center;"><div style="font-size:20px; font-weight:bold; color:#34c759;">${formatNumber(done)}</div><div style="font-size:12px; color:#888;">انجام‌شده</div></div>
            <div style="background:#f5f5f7; padding:15px; border-radius:10px; text-align:center;"><div style="font-size:20px; font-weight:bold; color:#ff9500;">${formatNumber(pending)}</div><div style="font-size:12px; color:#888;">باقی‌مانده</div></div>
            <div style="background:#f5f5f7; padding:15px; border-radius:10px; text-align:center;"><div style="font-size:20px; font-weight:bold; color:#0071e3;">${formatNumber(percent)}٪</div><div style="font-size:12px; color:#888;">درصد انجام</div></div>
        </div>
        <div style="background:#e5e5ea; height:20px; border-radius:10px; overflow:hidden; margin-bottom:20px;">
            <div style="background:linear-gradient(90deg, #34c759, #30d158); height:100%; width:${percent}%; border-radius:10px; transition:width 0.5s;"></div>
        </div>
    `;

    const dayCounts = {};
    monthTasks.forEach(function(task) {
        if (!dayCounts[task.date]) dayCounts[task.date] = { total: 0, done: 0 };
        dayCounts[task.date].total++;
        if (task.done) dayCounts[task.date].done++;
    });

    html += `<div style="margin-top:20px;"><h3 style="font-size:15px; margin-bottom:10px;">روزهای فعال</h3>`;
    Object.keys(dayCounts).sort().forEach(function(date) {
        const c = dayCounts[date];
        html += `<div style="display:flex; justify-content:space-between; padding:10px; background:#f5f5f7; border-radius:8px; margin-bottom:5px; font-size:13px;"><span style="color:#555;">${toPersianDate(date)}</span><span style="color:#0071e3; font-weight:bold;">${formatNumber(c.done)} از ${formatNumber(c.total)}</span></div>`;
    });
    html += `</div>`;
    reportBody.innerHTML = html;
}

// ===== کار تکراری =====
function openRecurringModal() {
    recTitle.value = "";
    recTime.value = "";
    recReminderCheck.checked = false;
    document.getElementById("recStartDate").value = "";
    document.getElementById("recEndDate").value = "";
    document.getElementById("recWeekStart").value = "";
    document.getElementById("recWeekEnd").value = "";
    document.getElementById("recSpecificDate").value = "";
    document.getElementById("recStartDateText").textContent = "انتخاب تاریخ...";
    document.getElementById("recEndDateText").textContent = "انتخاب تاریخ...";
    document.getElementById("recWeekStartText").textContent = "انتخاب تاریخ...";
    document.getElementById("recWeekEndText").textContent = "انتخاب تاریخ...";
    document.getElementById("recSpecificDateText").textContent = "انتخاب تاریخ...";
    specificDates = [];
    renderSpecificDates();

    const recTypeRadios = document.querySelectorAll('input[name="recType"]');
    recTypeRadios.forEach(r => r.checked = false);
    if (recTypeRadios.length > 0) recTypeRadios[0].checked = true;
    showRecSection("range");

    document.querySelectorAll(".weekday").forEach(cb => cb.checked = false);
    recurringModal.classList.add("active");
}

function showRecSection(type) {
    recRangeSection.style.display = "none";
    recWeekdaysSection.style.display = "none";
    recSpecificSection.style.display = "none";
    if (type === "range") recRangeSection.style.display = "block";
    else if (type === "weekdays") recWeekdaysSection.style.display = "block";
    else if (type === "specific") recSpecificSection.style.display = "block";
}

function renderSpecificDates() {
    specificDatesList.innerHTML = "";
    if (specificDates.length === 0) {
        specificDatesList.innerHTML = '<li style="text-align:center; color:#aaa; background:none; padding:10px;">هنوز روزی اضافه نشده</li>';
        return;
    }
    specificDates.forEach(function(date, index) {
        const li = document.createElement("li");
        li.style.cssText = "display:flex; justify-content:space-between; padding:8px; background:#f5f5f7; border-radius:8px; margin-bottom:5px; font-size:13px;";
        li.innerHTML = `<span>${toPersianDate(date)}</span><button class="remove-date-btn" onclick="removeSpecificDate(${index})" style="background:none; border:none; color:#ff3b30; cursor:pointer;">✕</button>`;
        specificDatesList.appendChild(li);
    });
}

window.removeSpecificDate = function(index) {
    specificDates.splice(index, 1); 
    renderSpecificDates();
}

function buildRecurringTasks() {
    const title = recTitle.value.trim();
    const time = recTime.value;
    const wantReminder = recReminderCheck.checked;

    if (title === "") { alert("لطفاً عنوان کار را بنویس"); return; }

    if (wantReminder && !time) {
        alert("برای یادآور، لطفاً ساعت کارها را هم وارد کن");
        return;
    }

    let type = "range";
    const checkedRadio = document.querySelector('input[name="recType"]:checked');
    if (checkedRadio) type = checkedRadio.value;

    let allDates = [];

    if (type === "range") {
        const start = document.getElementById("recStartDate").value;
        const end = document.getElementById("recEndDate").value;
        if (!start || !end) { alert("لطفاً تاریخ شروع و پایان را انتخاب کن"); return; }
        if (start > end) { alert("تاریخ شروع باید قبل از پایان باشد"); return; }
        let current = start;
        while (current <= end) {
            allDates.push(current);
            current = addDays(current, 1);
        }
    } else if (type === "weekdays") {
        const selectedWeekdays = [];
        document.querySelectorAll(".weekday").forEach(cb => {
            if (cb.checked) selectedWeekdays.push(Number(cb.value));
        });
        if (selectedWeekdays.length === 0) { alert("حداقل یک روز هفته را انتخاب کن"); return; }
        const start = document.getElementById("recWeekStart").value;
        const end = document.getElementById("recWeekEnd").value;
        if (!start || !end) { alert("لطفاً تاریخ شروع و پایان را انتخاب کن"); return; }
        if (start > end) { alert("تاریخ شروع باید قبل از پایان باشد"); return; }
        let current = start;
        while (current <= end) {
            const dayOfWeek = new Date(current + "T00:00:00").getDay();
            if (selectedWeekdays.includes(dayOfWeek)) allDates.push(current);
            current = addDays(current, 1);
        }
    } else if (type === "specific") {
        if (specificDates.length === 0) { alert("حداقل یک روز اضافه کن"); return; }
        allDates = [...specificDates];
    }

    if (allDates.length === 0) { alert("هیچ روزی برای ساخت کار پیدا نشد"); return; }

    allDates = [...new Set(allDates)];

    allDates.forEach(function(date) {
        const dayTasks = tasks.filter(t => t.date === date);
        const maxOrder = dayTasks.length > 0 ? Math.max(...dayTasks.map(t => t.order || 0)) + 1 : 0;
        tasks.push({
            text: title,
            done: false,
            date: date,
            time: time,
            order: maxOrder,
            reminder: wantReminder
        });
    });

    saveTasks();
    showTasks();
    initReminders();
    recurringModal.classList.remove("active");

    if (wantReminder) {
        alert(`${formatNumber(allDates.length)} کار ساخته شد ✅\n🔔 یادآور برای ساعت ${time} تنظیم شد`);
    } else {
        alert(`${formatNumber(allDates.length)} کار ساخته شد ✅`);
    }
}

// ===== شروع نهایی =====
document.addEventListener("DOMContentLoaded", function() {
    tasks = JSON.parse(localStorage.getItem("tasks")) || [];
    activeDate = getTodayString();

    if (typeof initThemeAndSidebar === 'function') initThemeAndSidebar();

    updateDateLabel();
    showTasks();
    initShamsiCalendarForTask();
    initReminders();

    addBtn.addEventListener("click", addTask);
    taskInput.addEventListener("keypress", function(e) { if (e.key === "Enter") addTask(); });

    prevDayBtn.addEventListener("click", function() { activeDate = addDays(activeDate, -1); updateDateLabel(); showTasks(); });
    nextDayBtn.addEventListener("click", function() { activeDate = addDays(activeDate, 1); updateDateLabel(); showTasks(); });

    reportBtn.addEventListener("click", function() { showMonthlyReport(); reportModal.classList.add("active"); });
    closeReportBtn.addEventListener("click", function() { reportModal.classList.remove("active"); });

    recurringBtn.addEventListener("click", openRecurringModal);
    closeRecurringBtn.addEventListener("click", function() { recurringModal.classList.remove("active"); });
    recCancelBtn.addEventListener("click", function() { recurringModal.classList.remove("active"); });
    recSubmitBtn.addEventListener("click", buildRecurringTasks);

    document.querySelectorAll('input[name="recType"]').forEach(function(radio) {
        radio.addEventListener("change", function() { showRecSection(radio.value); });
    });

    addSpecificDateBtn.addEventListener("click", function() {
        const date = document.getElementById("recSpecificDate").value;
        if (!date) { alert("لطفاً یک تاریخ انتخاب کن"); return; }
        if (specificDates.includes(date)) { alert("این تاریخ قبلاً اضافه شده"); return; }
        specificDates.push(date);
        specificDates.sort();
        renderSpecificDates();
        document.getElementById("recSpecificDate").value = "";
        document.getElementById("recSpecificDateText").textContent = "انتخاب تاریخ...";
    });

    const statsToggle = document.getElementById("statsToggle");
    const statsBody = document.getElementById("statsBody");
    const statsArrow = document.getElementById("statsArrow");
    if (statsToggle && statsBody) {
        if (localStorage.getItem("statsOpen") === "true") {
            statsBody.style.maxHeight = "200px"; 
            statsBody.style.paddingBottom = "15px";
            if (statsArrow) statsArrow.style.transform = "rotate(180deg)";
        }
        statsToggle.addEventListener("click", function() {
            const isOpen = statsBody.style.maxHeight && statsBody.style.maxHeight !== "0px";
            if (isOpen) {
                statsBody.style.maxHeight = "0px"; 
                statsBody.style.paddingBottom = "0px";
                if (statsArrow) statsArrow.style.transform = "rotate(0deg)";
                localStorage.setItem("statsOpen", "false");
            } else {
                statsBody.style.maxHeight = "200px"; 
                statsBody.style.paddingBottom = "15px";
                if (statsArrow) statsArrow.style.transform = "rotate(180deg)";
                localStorage.setItem("statsOpen", "true");
            }
        });
    }
});