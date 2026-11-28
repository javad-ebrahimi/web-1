// ═══════════════════════════════════════════════
// ═══════ داشبورد ═══════
// ═══════════════════════════════════════════════

let tasks = [];
let expenses = [];
let notes = [];
let budget = 0;

document.addEventListener("DOMContentLoaded", function() {
    tasks = JSON.parse(localStorage.getItem("tasks")) || [];
    expenses = JSON.parse(localStorage.getItem("expenses")) || [];
    notes = JSON.parse(localStorage.getItem("notes")) || [];
    budget = Number(localStorage.getItem("budget")) || 0;

    if (typeof initThemeAndSidebar === 'function') initThemeAndSidebar();

    initHeader();
    initQuoteModal();
    checkBackupReminder();
    updateProgressRing();
    renderTodayTasks();
    renderTodayExpenses();
    renderRecentNotes();
    initChatbot();
    initQuickModals();
});

function initHeader() {
    const currentDateEl = document.getElementById("currentDate");
    const greetingEl = document.getElementById("greetingText");

    if (currentDateEl) {
        const today = getTodayString();
        const dateObj = new Date(today + "T00:00:00");
        const weekday = dateObj.toLocaleDateString("fa-IR", { weekday: "long" });

        const fmt = new Intl.DateTimeFormat("en-US-u-ca-persian", {
            year: "numeric", month: "numeric", day: "numeric"
        });
        const parts = fmt.formatToParts(dateObj);
        const p = {};
        parts.forEach(part => { if (part.type !== "literal") p[part.type] = parseInt(part.value); });

        const shamsiMonths = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
                              "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];

        const toFa = (n) => String(n).replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]);
        currentDateEl.textContent = `${weekday} ${toFa(p.day)} ${shamsiMonths[p.month - 1]} ${toFa(p.year)}`;
    }

    if (greetingEl) {
        const hour = new Date().getHours();
        let greet = "سلام 👋";
        if (hour < 12) greet = "صبح بخیر ☀️";
        else if (hour < 18) greet = "ظهر بخیر 🌤️";
        else greet = "شب بخیر 🌙";
        greetingEl.textContent = greet;
    }
}

function checkBackupReminder() {
    const banner = document.getElementById("backupBanner");
    if (!banner) return;

    const lastBackup = localStorage.getItem("lastBackupDate");
    let showBanner = false;

    if (!lastBackup) {
        const totalItems = tasks.length + expenses.length + notes.length;
        if (totalItems >= 3) showBanner = true;
    } else {
        const lastDate = new Date(lastBackup);
        const now = new Date();
        const diffDays = Math.ceil(Math.abs(now - lastDate) / (1000 * 60 * 60 * 24));
        if (diffDays >= 7) showBanner = true;
    }

    if (showBanner) banner.style.display = "flex";
    else banner.style.display = "none";

    const closeBtn = document.getElementById("closeBackupBanner");
    if (closeBtn) {
        closeBtn.addEventListener("click", function() {
            banner.style.display = "none";
            localStorage.setItem("lastBackupDate", new Date().toISOString());
        });
    }
}

function updateProgressRing() {
    const today = getTodayString();
    const todayTasks = tasks.filter(t => t.date === today);
    const done = todayTasks.filter(t => t.done).length;
    const total = todayTasks.length;
    const percent = total === 0 ? 0 : Math.round((done / total) * 100);

    const ring = document.getElementById("progressRing");
    if (!ring) return;

    const offset = (2 * Math.PI * 52) - (percent / 100) * (2 * Math.PI * 52);
    ring.style.strokeDashoffset = offset;
    ring.style.stroke = percent >= 80 ? "#34c759" : percent >= 40 ? "#ff9500" : percent > 0 ? "#0071e3" : "#e5e5ea";

    document.getElementById("progressPercent").textContent = formatNumber(percent) + "٪";
    document.getElementById("progressDetail").textContent = `${formatNumber(done)} از ${formatNumber(total)} انجام شده`;
    document.getElementById("progressTitle").textContent = total === 0 ? "کاری ثبت نشده" : percent === 100 ? "🎉 همه انجام شد!" : "کارهای امروز";
    document.getElementById("statStreak").textContent = formatNumber(calculateStreak());
    document.getElementById("statTotalTasks").textContent = formatNumber(tasks.length);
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

function refreshHome() {
    tasks = JSON.parse(localStorage.getItem("tasks")) || [];
    expenses = JSON.parse(localStorage.getItem("expenses")) || [];
    renderTodayTasks();
    renderTodayExpenses();
    updateProgressRing();
}

function renderTodayTasks() {
    const today = getTodayString();
    const todayTasks = tasks.filter(t => t.date === today);
    const listEl = document.getElementById("homeTaskList");
    if (!listEl) return;

    if (todayTasks.length === 0) {
        listEl.innerHTML = '<li style="text-align:center; color:#aaa; font-size:12px; padding:15px 0; border:none;">کاری ثبت نشده</li>';
        return;
    }

    const sorted = [...todayTasks].sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        return (a.time || "").localeCompare(b.time || "");
    });

    listEl.innerHTML = "";
    sorted.forEach(task => {
        const realIndex = tasks.indexOf(task);
        const li = document.createElement("li");
        if (task.done) li.classList.add("done");
        li.innerHTML = `
            <div class="mini-check" onclick="toggleHomeTask(${realIndex})">${task.done ? '✓' : ''}</div>
            <span class="task-mini-text">${escapeHtml(task.text)}</span>
            ${task.time ? `<span class="task-mini-time">${task.time}</span>` : ""}
            <button class="mini-del" onclick="deleteHomeTask(${realIndex})">✕</button>
        `;
        listEl.appendChild(li);
    });
}

window.toggleHomeTask = function(index) {
    tasks[index].done = !tasks[index].done;
    localStorage.setItem("tasks", JSON.stringify(tasks));
    refreshHome();
};

window.deleteHomeTask = function(index) {
    if (!confirm("این کار حذف بشه؟")) return;
    tasks.splice(index, 1);
    localStorage.setItem("tasks", JSON.stringify(tasks));
    refreshHome();
};

function renderTodayExpenses() {
    const today = getTodayString();
    const todayExpenses = expenses.filter(e => e.date === today);
    const listEl = document.getElementById("homeExpensesList");
    if (!listEl) return;

    if (todayExpenses.length === 0) {
        listEl.innerHTML = '<div style="text-align:center; color:#aaa; font-size:12px; padding:15px 0;">هزینه‌ای ثبت نشده</div>';
        return;
    }

    listEl.innerHTML = "";
    todayExpenses.forEach(exp => {
        const realIndex = expenses.indexOf(exp);
        const div = document.createElement("div");
        div.className = "mini-expense-item";
        div.innerHTML = `
            <span class="exp-desc">${escapeHtml(exp.desc)}</span>
            <span class="exp-amount">${formatNumber(exp.amount)}</span>
            <button class="exp-del" onclick="deleteHomeExpense(${realIndex})">✕</button>
        `;
        listEl.appendChild(div);
    });
}

window.deleteHomeExpense = function(index) {
    if (!confirm("این هزینه حذف بشه؟")) return;
    expenses.splice(index, 1);
    localStorage.setItem("expenses", JSON.stringify(expenses));
    refreshHome();
};

function renderRecentNotes() {
    const listEl = document.getElementById("homeNotesList");
    if (!listEl) return;

    const recent = [...notes].sort((a, b) => b.id - a.id).slice(0, 2);

    if (recent.length === 0) {
        listEl.innerHTML = '<div style="text-align:center; color:#aaa; font-size:12px; padding:15px 0;">یادداشتی نداری</div>';
        return;
    }

    listEl.innerHTML = "";
    recent.forEach(note => {
        const a = document.createElement("a");
        a.href = "notes.html";
        a.className = "mini-note";
        a.innerHTML = `
            <div class="mini-note-title">${escapeHtml(note.title)}</div>
            <div class="mini-note-preview">${escapeHtml(note.content)}</div>
        `;
        listEl.appendChild(a);
    });
}

function initQuoteModal() {
    const modal = document.getElementById("quoteModal");
    const quoteText = document.getElementById("quoteText");
    const closeBtn = document.getElementById("closeQuoteBtn");
    if (!modal || !quoteText) return;

    const quotes = [
        "امروز بهترین روز برای شروع است.",
        "موفقیت از قدم‌های کوچک شروع می‌شود.",
        "به جای اینکه منتظر انگیزه باشی، شروع کن؛ انگیزه در مسیر پیدا می‌شود.",
        "هر روز یک فرصت جدید برای بهتر شدن است.",
        "کارهای بزرگ با قدم‌های کوچک ساخته می‌شوند.",
        "تنها راه انجام دادن کارها، شروع کردن است.",
        "پیشرفت، نتیجه‌ی تکرار کارهای کوچک است.",
        "به خودت ایمان داشته باش، تو توانایی بیشتری از آنچه فکر می‌کنی داری."
    ];

    const dayOfYear = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
    quoteText.textContent = `«${quotes[dayOfYear % quotes.length]}»`;

    setTimeout(() => modal.classList.add("active"), 300);
    if (closeBtn) closeBtn.addEventListener("click", () => modal.classList.remove("active"));
    modal.addEventListener("click", e => { if (e.target === modal) modal.classList.remove("active"); });
}

function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

// ===== مودال‌های افزودن سریع =====
function initQuickModals() {
    // مودال کار
    const quickTaskModal = document.getElementById("quickTaskModal");
    const homeAddTaskBtn = document.getElementById("homeAddTaskBtn");
    const closeQuickTask = document.getElementById("closeQuickTask");
    const quickTaskSave = document.getElementById("quickTaskSave");
    const quickTaskInput = document.getElementById("quickTaskInput");
    const quickTaskTime = document.getElementById("quickTaskTime");

    if (homeAddTaskBtn) {
        homeAddTaskBtn.addEventListener("click", () => {
            quickTaskInput.value = "";
            quickTaskTime.value = "";
            quickTaskModal.classList.add("active");
            setTimeout(() => quickTaskInput.focus(), 100);
        });
    }
    if (closeQuickTask) closeQuickTask.addEventListener("click", () => quickTaskModal.classList.remove("active"));
    if (quickTaskModal) quickTaskModal.addEventListener("click", e => { if (e.target === quickTaskModal) quickTaskModal.classList.remove("active"); });
    if (quickTaskSave) {
        quickTaskSave.addEventListener("click", () => {
            const text = quickTaskInput.value.trim();
            if (text === "") { alert("لطفاً یک کار بنویس"); return; }
            const today = getTodayString();
            tasks.push({ text: text, done: false, date: today, time: quickTaskTime.value, order: tasks.length });
            localStorage.setItem("tasks", JSON.stringify(tasks));
            quickTaskModal.classList.remove("active");
            refreshHome();
        });
    }
    if (quickTaskInput) quickTaskInput.addEventListener("keypress", e => { if (e.key === "Enter") quickTaskSave.click(); });

    // مودال هزینه
    const quickExpenseModal = document.getElementById("quickExpenseModal");
    const homeAddExpenseBtn = document.getElementById("homeAddExpenseBtn");
    const closeQuickExpense = document.getElementById("closeQuickExpense");
    const quickExpenseSave = document.getElementById("quickExpenseSave");
    const quickExpenseDesc = document.getElementById("quickExpenseDesc");
    const quickExpenseAmount = document.getElementById("quickExpenseAmount");
    const quickExpenseCategory = document.getElementById("quickExpenseCategory");

    if (quickExpenseCategory) {
        const cats = JSON.parse(localStorage.getItem("expenseCategories")) || ["غذا", "حمل و نقل", "خرید", "قبوض", "سلامت", "سرگرمی", "سایر"];
        quickExpenseCategory.innerHTML = "";
        cats.forEach(c => {
            quickExpenseCategory.innerHTML += `<option value="${c}">${c}</option>`;
        });
    }

    if (homeAddExpenseBtn) {
        homeAddExpenseBtn.addEventListener("click", () => {
            quickExpenseDesc.value = "";
            quickExpenseAmount.value = "";
            quickExpenseModal.classList.add("active");
            setTimeout(() => quickExpenseDesc.focus(), 100);
        });
    }
    if (closeQuickExpense) closeQuickExpense.addEventListener("click", () => quickExpenseModal.classList.remove("active"));
    if (quickExpenseModal) quickExpenseModal.addEventListener("click", e => { if (e.target === quickExpenseModal) quickExpenseModal.classList.remove("active"); });
    if (quickExpenseAmount) {
        quickExpenseAmount.addEventListener("input", function() {
            const digits = String(this.value).replace(/\D/g, "");
            this.value = digits === "" ? "" : Number(digits).toLocaleString("en-US");
        });
    }
    if (quickExpenseSave) {
        quickExpenseSave.addEventListener("click", () => {
            const desc = quickExpenseDesc.value.trim();
            const amount = Number(String(quickExpenseAmount.value).replace(/,/g, ""));
            const category = quickExpenseCategory.value;
            if (desc === "") { alert("لطفاً توضیح هزینه را بنویس"); return; }
            if (!amount || amount <= 0) { alert("لطفاً مبلغ معتبر وارد کن"); return; }
            const today = getTodayString();
            expenses.push({ desc, amount, category, date: today });
            localStorage.setItem("expenses", JSON.stringify(expenses));
            quickExpenseModal.classList.remove("active");
            refreshHome();
        });
    }
    if (quickExpenseDesc) quickExpenseDesc.addEventListener("keypress", e => { if (e.key === "Enter") quickExpenseSave.click(); });
}

// ===== چت‌بات دستیار مالی =====
function initChatbot() {
    const fab = document.getElementById("chatbotBtn");
    const modal = document.getElementById("chatbotModal");
    const closeBtn = document.getElementById("closeChatbot");
    const input = document.getElementById("chatbotInput");
    const sendBtn = document.getElementById("chatbotSend");
    const messages = document.getElementById("chatbotMessages");
    const suggestions = document.getElementById("chatbotSuggestions");

    if (!fab || !modal) return;

    fab.addEventListener("click", function() {
        modal.classList.add("active");
        setTimeout(() => input.focus(), 300);
        if (messages.children.length === 0) {
            addBotMessage("سلام 👋 من دستیار مالی تو هستم. چه کمکی می‌تونم بکنم؟");
        }
    });

    closeBtn.addEventListener("click", () => modal.classList.remove("active"));
    modal.addEventListener("click", e => { if (e.target === modal) modal.classList.remove("active"); });

    sendBtn.addEventListener("click", sendMessage);
    input.addEventListener("keypress", e => { if (e.key === "Enter") sendMessage(); });

    suggestions.querySelectorAll(".suggestion-chip").forEach(chip => {
        chip.addEventListener("click", function() {
            input.value = this.dataset.q;
            sendMessage();
        });
    });

    function sendMessage() {
        const text = input.value.trim();
        if (text === "") return;
        addUserMessage(text);
        input.value = "";
        setTimeout(() => {
            const reply = getBotReply(text);
            addBotMessage(reply);
        }, 400);
    }

    function addUserMessage(text) {
        const div = document.createElement("div");
        div.className = "chat-msg user";
        div.textContent = text;
        messages.appendChild(div);
        scrollToBottom();
    }

    function addBotMessage(content) {
        const typing = document.createElement("div");
        typing.className = "chat-msg typing";
        typing.innerHTML = "<span></span><span></span><span></span>";
        messages.appendChild(typing);
        scrollToBottom();

        setTimeout(() => {
            typing.remove();
            const div = document.createElement("div");
            div.className = "chat-msg bot";

            if (typeof content === "string") {
                div.innerHTML = content;
                messages.appendChild(div);
                scrollToBottom();
                return;
            }

            div.innerHTML = content.text;

            if (content.chart) {
                const chartWrap = document.createElement("div");
                chartWrap.className = "chat-chart-wrap";
                const canvas = document.createElement("canvas");
                canvas.id = "chatChart_" + Date.now();
                chartWrap.appendChild(canvas);
                div.appendChild(chartWrap);

                messages.appendChild(div);
                scrollToBottom();

                setTimeout(() => {
                    if (typeof Chart === "undefined") return;
                    new Chart(canvas, {
                        type: "doughnut",
                        data: {
                            labels: content.chart.labels,
                            datasets: [{
                                data: content.chart.data,
                                backgroundColor: content.chart.colors,
                                borderWidth: 2,
                                borderColor: "#ffffff"
                            }]
                        },
                        options: {
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: {
                                legend: {
                                    position: "bottom",
                                    labels: {
                                        font: { family: "Vazirmatn", size: 11 },
                                        padding: 10,
                                        usePointStyle: true,
                                        boxWidth: 8
                                    }
                                },
                                tooltip: {
                                    callbacks: {
                                        label: ctx => ctx.label + ": " + ctx.parsed.toLocaleString("fa-IR") + " ریال"
                                    },
                                    bodyFont: { family: "Vazirmatn" }
                                }
                            }
                        }
                    });
                }, 100);
            } else {
                messages.appendChild(div);
                scrollToBottom();
            }
        }, 600);
    }

    function scrollToBottom() {
        messages.scrollTop = messages.scrollHeight;
    }
}

function getBotReply(question) {
    const q = question.toLowerCase();
    const now = new Date();
    const today = getTodayString();

    const allExpenses = JSON.parse(localStorage.getItem("expenses")) || [];
    const allTasks = JSON.parse(localStorage.getItem("tasks")) || [];
    const allGoals = JSON.parse(localStorage.getItem("goals")) || [];
    const budget = Number(localStorage.getItem("budget")) || 0;

    const monthExpenses = allExpenses.filter(e => {
        const d = new Date(e.date + "T00:00:00");
        return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    });
    const monthTotal = monthExpenses.reduce((s, e) => s + e.amount, 0);

    if (q.includes("سلام") || q.includes("درود") || q.includes("هی")) {
        const hour = new Date().getHours();
        const greet = hour < 12 ? "صبح بخیر ☀️" : hour < 18 ? "ظهر بخیر 🌤️" : "شب بخیر 🌙";
        return `${greet}! چه سوالی داری؟ می‌تونی از دکمه‌های پایین استفاده کنی.`;
    }

    if (q.includes("خرج") || q.includes("هزینه") || q.includes("پول")) {
        if (q.includes("این ماه") || q.includes("ماه")) {
            if (monthTotal === 0) return "این ماه هنوز هزینه‌ای ثبت نکردی! 📝";
            const chartData = buildExpenseChart(monthExpenses);
            return {
                text: `این ماه <strong>${formatNumber(monthTotal)} ریال</strong> خرج کردی در ${formatNumber(monthExpenses.length)} تراکنش.<br><br>میانگین روزانه: <strong>${formatNumber(Math.round(monthTotal / now.getDate()))} ریال</strong>`,
                chart: chartData
            };
        }
        if (q.includes("بیشترین") || q.includes("بزرگترین")) {
            if (allExpenses.length === 0) return "هنوز هزینه‌ای ثبت نکردی!";
            const biggest = allExpenses.reduce((max, e) => e.amount > max.amount ? e : max, allExpenses[0]);
            return `بزرگترین هزینه‌ات: <strong>${formatNumber(biggest.amount)} ریال</strong><br>برای: ${escapeHtml(biggest.desc)}<br>تاریخ: ${toPersianDate(biggest.date)}`;
        }
        if (q.includes("دسته") || q.includes("کجا") || q.includes("چی")) {
            if (monthExpenses.length === 0) return "این ماه هزینه‌ای نداری!";
            const cats = {};
            monthExpenses.forEach(e => {
                const c = e.category || "سایر";
                cats[c] = (cats[c] || 0) + e.amount;
            });
            const sorted = Object.entries(cats).sort((a, b) => b[1] - a[1]);
            let html = "بیشترین هزینه‌های این ماه:<br>";
            sorted.slice(0, 3).forEach(([cat, amount]) => {
                const percent = Math.round((amount / monthTotal) * 100);
                html += `• ${cat}: <strong>${formatNumber(amount)} ریال</strong> (${formatNumber(percent)}٪)<br>`;
            });
            return html;
        }
        if (q.includes("میانگین")) {
            if (monthTotal === 0) return "این ماه هزینه‌ای نداری!";
            return `میانگین هزینه روزانه این ماه: <strong>${formatNumber(Math.round(monthTotal / now.getDate()))} ریال</strong>`;
        }
        return {
            text: `این ماه <strong>${formatNumber(monthTotal)} ریال</strong> خرج کردی.<br><br>می‌تونی بپرسی:<br>• بیشترین هزینه‌ام کجاست؟<br>• چند درصد بودجه رفته؟`,
            chart: monthTotal > 0 ? buildExpenseChart(monthExpenses) : null
        };
    }

    if (q.includes("بودجه")) {
        if (budget <= 0) return "هنوز بودجه‌ای تنظیم نکردی! برو به صفحه هزینه‌ها و بودجه ماهانه رو تعیین کن. 🎯";
        const percent = Math.round((monthTotal / budget) * 100);
        const remaining = budget - monthTotal;
        if (percent >= 100) {
            return `⚠️ <strong>بودجه رد شده!</strong><br>${formatNumber(Math.abs(remaining))} ریال بیش از بودجه خرج کردی.`;
        } else if (percent >= 80) {
            return `⏰ <strong>${formatNumber(percent)}٪</strong> بودجه رفته.<br>فقط ${formatNumber(remaining)} ریال باقی مونده!`;
        }
        return `✅ <strong>${formatNumber(percent)}٪</strong> بودجه رفته.<br>${formatNumber(remaining)} ریال باقی مونده.`;
    }

    if (q.includes("کار") || q.includes("تسک") || q.includes("انجام")) {
        const todayTasks = allTasks.filter(t => t.date === today);
        const done = todayTasks.filter(t => t.done).length;
        const total = todayTasks.length;
        const doneAll = allTasks.filter(t => t.done).length;
        if (total === 0) {
            return `امروز کاری ثبت نکردی! برو به صفحه کارها و کار جدید اضافه کن. 📋<br><br>کل کارها: ${formatNumber(allTasks.length)} (${formatNumber(doneAll)} انجام‌شده)`;
        }
        return `امروز: <strong>${formatNumber(done)} از ${formatNumber(total)}</strong> انجام شده.<br>کل کارها: ${formatNumber(allTasks.length)} (${formatNumber(doneAll)} انجام‌شده)`;
    }

    if (q.includes("هدف") || q.includes("پس‌انداز") || q.includes("آرزو")) {
        if (allGoals.length === 0) return "هنوز هدفی نداری! برو به صفحه اهداف و اولین هدفت رو تعریف کن. 🎯";
        const completed = allGoals.filter(g => g.current >= g.target).length;
        const active = allGoals.length - completed;
        return `تو ${formatNumber(allGoals.length)} هدف داری:<br>✅ ${formatNumber(completed)} تکمیل‌شده<br>🎯 ${formatNumber(active)} در حال پیشرفت`;
    }

    if (q.includes("پیشنهاد") || q.includes("صرفه") || q.includes("کم")) {
        if (monthExpenses.length === 0) return "اول چند تا هزینه ثبت کن تا بتونم پیشنهاد بدم! 😊";
        const cats = {};
        monthExpenses.forEach(e => {
            const c = e.category || "سایر";
            cats[c] = (cats[c] || 0) + e.amount;
        });
        const sorted = Object.entries(cats).sort((a, b) => b[1] - a[1]);
        const topCat = sorted[0];
        const savings = Math.round(topCat[1] * 0.1);
        return `💡 بیشترین هزینه‌ات در دسته <strong>${topCat[0]}</strong> با ${formatNumber(topCat[1])} ریال است.<br><br>اگر ۱۰٪ این دسته رو کم کنی، <strong>${formatNumber(savings)} ریال</strong> پس‌انداز می‌کنی!`;
    }

    if (q.includes("کمک") || q.includes("چیکار") || q.includes("چه کاری")) {
        return "می‌تونم کمکت کنم با:<br>• 💰 این ماه چقدر خرج کردم؟<br>• 📊 بیشترین هزینه‌ام کجاست؟<br>• 🎯 چند درصد بودجه رفته؟<br>• ✅ وضعیت کارهام چطوره؟<br>• 🏆 اهدافم چطورن؟<br>• 💡 پیشنهاد صرفه‌جویی";
    }

    return "متوجه نشدم! 😅<br>می‌تونی از دکمه‌های پایین استفاده کنی یا بپرسی:<br>«این ماه چقدر خرج کردم؟»";
}

function buildExpenseChart(expensesList) {
    const cats = {};
    expensesList.forEach(e => {
        const c = e.category || "سایر";
        cats[c] = (cats[c] || 0) + e.amount;
    });
    const labels = Object.keys(cats);
    const data = Object.values(cats);
    const colors = ["#0071e3", "#34c759", "#ff9500", "#ff3b30", "#af52de", "#5ac8fa", "#ffcc00"];
    return {
        labels: labels,
        data: data,
        colors: colors.slice(0, labels.length)
    };
}

// ===== بروزرسانی هنگام برگشت به صفحه =====
window.addEventListener("pageshow", function(event) {
    if (event.persisted) {
        tasks = JSON.parse(localStorage.getItem("tasks")) || [];
        expenses = JSON.parse(localStorage.getItem("expenses")) || [];
        notes = JSON.parse(localStorage.getItem("notes")) || [];
        budget = Number(localStorage.getItem("budget")) || 0;

        if (typeof initHeader === 'function') initHeader();
        updateProgressRing();
        renderTodayTasks();
        renderTodayExpenses();
        renderRecentNotes();
    }
});