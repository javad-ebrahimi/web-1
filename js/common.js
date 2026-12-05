// ===== توابع تاریخ =====
function getTodayString() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function addDays(dateString, days) {
    const date = new Date(dateString + "T00:00:00");
    date.setDate(date.getDate() + days);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function toPersianDate(dateString) {
    return new Date(dateString + "T00:00:00").toLocaleDateString("fa-IR", {
        weekday: "long", year: "numeric", month: "long", day: "numeric"
    });
}

function formatNumber(num) { return num.toLocaleString("fa-IR"); }

// ===== توابع شمسی =====
const shamsiMonths = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];

function getShamsiParts(date) {
    const fmt = new Intl.DateTimeFormat("en-US-u-ca-persian", {
        year: "numeric", month: "numeric", day: "numeric"
    });
    const parts = fmt.formatToParts(date);
    const result = {};
    parts.forEach(p => { if (p.type !== "literal") result[p.type] = parseInt(p.value); });
    return result;
}

function getShamsiMonthRange(shamsiYear, shamsiMonth) {
    const start = shamsiToGregorian(`${shamsiYear}/${String(shamsiMonth).padStart(2, "0")}/01`);
    let nextMonth = shamsiMonth + 1;
    let nextYear = shamsiYear;
    if (nextMonth > 12) { nextMonth = 1; nextYear++; }
    const nextStart = shamsiToGregorian(`${nextYear}/${String(nextMonth).padStart(2, "0")}/01`);
    const endDate = new Date(nextStart + "T00:00:00");
    endDate.setDate(endDate.getDate() - 1);
    const end = `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, "0")}-${String(endDate.getDate()).padStart(2, "0")}`;
    return { start, end };
}

// ✅ تابع جدید: تعداد روزهای سپری‌شده از ماه شمسی (روز فعلی)
function getDaysPassedInShamsiMonth() {
    const now = new Date();
    const shamsiNow = getShamsiParts(now);
    return shamsiNow.day;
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

// ===== تم تاریک/روشن =====
function applySavedTheme() {
    const saved = localStorage.getItem("theme");
    if (saved === "dark") {
        document.body.classList.add("dark");
    } else {
        document.body.classList.remove("dark");
    }
    const themeBtns = document.querySelectorAll("#themeBtn, .theme-btn");
    themeBtns.forEach(btn => {
        btn.textContent = (saved === "dark") ? "☀️" : "🌙";
    });
}

function toggleTheme() {
    document.body.classList.toggle("dark");
    const isDark = document.body.classList.contains("dark");
    localStorage.setItem("theme", isDark ? "dark" : "light");
    const themeBtns = document.querySelectorAll("#themeBtn, .theme-btn");
    themeBtns.forEach(btn => {
        btn.textContent = isDark ? "☀️" : "🌙";
    });
    window.dispatchEvent(new Event("themeChanged"));
}

// ===== ساخت منوها =====
function initThemeAndSidebar() {
    if (!document.querySelector('link[href="css/theme.css"]')) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'css/theme.css';
        document.head.appendChild(link);
    }

    if (!document.querySelector('.desktop-nav')) {
        const desktopNav = document.createElement('aside');
        desktopNav.className = 'desktop-nav';
        desktopNav.innerHTML = `
            <div style="display: flex; flex-direction: column; gap: 5px; width: 100%;">
                <a href="app.html" class="nav-item-home" title="خانه">🏠 <span>خانه</span></a>
                <a href="tasks.html" class="nav-item-home" title="کارها">📋 <span>کارها</span></a>
                <a href="expenses.html" class="nav-item-home" title="هزینه‌ها">💰 <span>هزینه‌ها</span></a>
                <a href="goals.html" class="nav-item-home" title="اهداف مالی">🎯 <span>اهداف</span></a>
                <a href="stats.html" class="nav-item-home" title="آمار و دستاوردها">📊 <span>آمار</span></a>
                <a href="calculator.html" class="nav-item-home" title="ماشین‌حساب">🧮 <span>ماشین‌حساب</span></a>
                <a href="calendar.html" class="nav-item-home" title="تقویم">📅 <span>تقویم</span></a>
                <a href="notes.html" class="nav-item-home" title="یادداشت‌ها">📝 <span>یادداشت</span></a>
                <a href="password.html" class="nav-item-home" title="تولید رمز">🔐 <span>تولید رمز</span></a>
                <a href="memory.html" class="nav-item-home" title="بازی حافظه">🧠 <span>بازی حافظه</span></a>
                <a href="qrcode.html" class="nav-item-home" title="QR Code">📱 <span>QR Code</span></a>
                <a href="settings.html" class="nav-item-home" title="تنظیمات">⚙️ <span>تنظیمات</span></a>
            </div>
        `;
        document.body.appendChild(desktopNav);

        const mobileHeader = document.createElement('div');
        mobileHeader.className = 'mobile-header';
        mobileHeader.innerHTML = `
            <button class="mobile-menu-btn">☰</button>
            <div class="mobile-title">مدیریت برنامه و هزینه</div>
            <a href="app.html" class="mobile-logo-btn" title="بازگشت به داشبورد">🏠</a>
        `;
        document.body.prepend(mobileHeader);
        const mobileBtn = mobileHeader.querySelector('.mobile-menu-btn');

        const mobileMenu = document.createElement('aside');
        mobileMenu.className = 'mobile-menu-overlay';
        mobileMenu.innerHTML = `
            <div class="mobile-menu-content">
                <button class="mobile-menu-close" id="closeMobileMenu">✕</button>
                <div style="display: flex; flex-direction: column; gap: 10px; margin-top: 20px;">
                    <a href="app.html" class="nav-item-home" style="flex-direction: row;">🏠 <span>خانه</span></a>
                    <a href="tasks.html" class="nav-item-home" style="flex-direction: row;">📋 <span>کارها</span></a>
                    <a href="expenses.html" class="nav-item-home" style="flex-direction: row;">💰 <span>هزینه‌ها</span></a>
                    <a href="goals.html" class="nav-item-home" style="flex-direction: row;">🎯 <span>اهداف</span></a>
                    <a href="stats.html" class="nav-item-home" style="flex-direction: row;">📊 <span>آمار</span></a>
                    <a href="calculator.html" class="nav-item-home" style="flex-direction: row;">🧮 <span>ماشین‌حساب</span></a>
                    <a href="calendar.html" class="nav-item-home" style="flex-direction: row;">📅 <span>تقویم</span></a>
                    <a href="notes.html" class="nav-item-home" style="flex-direction: row;">📝 <span>یادداشت‌ها</span></a>
                    <a href="password.html" class="nav-item-home" style="flex-direction: row;">🔐 <span>تولید رمز</span></a>
                    <a href="memory.html" class="nav-item-home" style="flex-direction: row;">🧠 <span>بازی حافظه</span></a>
                    <a href="qrcode.html" class="nav-item-home" style="flex-direction: row;">📱 <span>QR Code</span></a>
                    <a href="settings.html" class="nav-item-home" style="flex-direction: row;">⚙️ <span>تنظیمات</span></a>
                </div>
            </div>
        `;
        document.body.appendChild(mobileMenu);

        mobileBtn.addEventListener('click', () => mobileMenu.classList.add('active'));
        document.getElementById('closeMobileMenu').addEventListener('click', () => mobileMenu.classList.remove('active'));
        mobileMenu.addEventListener('click', (e) => { if (e.target === mobileMenu) mobileMenu.classList.remove('active'); });
    }
    applySavedTheme();
}

document.addEventListener("DOMContentLoaded", function() {
    initThemeAndSidebar();
    document.body.addEventListener("click", function(e) {
        if (e.target.closest("#themeBtn") || e.target.closest(".theme-btn")) toggleTheme();
    });
});

// ===== لود هوشمند آمار =====
const pagesNeedingStats = ["tasks.html", "expenses.html", "goals.html"];
const currentPage = window.location.pathname.split("/").pop();
if (pagesNeedingStats.includes(currentPage)) {
    if (!document.querySelector('script[src="js/stats.js"]')) {
        const script = document.createElement("script");
        script.src = "js/stats.js";
        script.onload = function() { if (typeof checkAchievements === 'function') checkAchievements(); };
        document.body.appendChild(script);
    }
}

// ===== PWA =====
if (!document.querySelector('link[rel="manifest"]')) {
    const manifestLink = document.createElement('link');
    manifestLink.rel = 'manifest';
    manifestLink.href = './manifest.json';
    document.head.appendChild(manifestLink);
}

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(err => console.error('❌ Service Worker failed:', err));
    });
}

function initCommon() {
    if (typeof initThemeAndSidebar === 'function') initThemeAndSidebar();
}