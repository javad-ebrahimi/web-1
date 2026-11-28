// ===== المان‌ها =====
const exportBtn = document.getElementById("exportBtn");
const importBtn = document.getElementById("importBtn");
const importFile = document.getElementById("importFile");
const clearAllBtn = document.getElementById("clearAllBtn");

// ===== شروع نهایی =====
document.addEventListener("DOMContentLoaded", function() {
    if (typeof initThemeAndSidebar === 'function') initThemeAndSidebar();

    // ۱. دانلود پشتیبان (Export)
    if (exportBtn) {
        exportBtn.addEventListener("click", function() {
            const data = {
                tasks: JSON.parse(localStorage.getItem("tasks")) || [],
                expenses: JSON.parse(localStorage.getItem("expenses")) || [],
                notes: JSON.parse(localStorage.getItem("notes")) || [],
                goals: JSON.parse(localStorage.getItem("goals")) || [],
                expenseCategories: JSON.parse(localStorage.getItem("expenseCategories")) || [],
                budget: localStorage.getItem("budget") || "0",
                theme: localStorage.getItem("theme") || "light",
                unlockedAchievements: JSON.parse(localStorage.getItem("unlockedAchievements")) || [],
                memoryBest: localStorage.getItem("memoryBest") || null,
                lastBackupDate: localStorage.getItem("lastBackupDate") || null
            };

            const jsonString = JSON.stringify(data, null, 2);
            const blob = new Blob([jsonString], { type: "application/json" });
            const url = URL.createObjectURL(blob);

            const a = document.createElement("a");
            a.href = url;
            const today = new Date().toISOString().split("T")[0];
            a.download = `backup-${today}.json`;
            a.click();

            URL.revokeObjectURL(url);

            localStorage.setItem("lastBackupDate", new Date().toISOString());

            alert("فایل پشتیبان (شامل کارها، هزینه‌ها، یادداشت‌ها، اهداف، بودجه و دستاوردها) دانلود شد ✅");
        });
    }

    // ۲. بازیابی از پشتیبان (Import)
    if (importBtn && importFile) {
        importBtn.addEventListener("click", function() {
            importFile.click();
        });

        importFile.addEventListener("change", function(e) {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();

            reader.onload = function(event) {
                try {
                    const data = JSON.parse(event.target.result);

                    if (!data.tasks && !data.expenses && !data.notes) {
                        alert("فایل پشتیبان نامعتبر است!");
                        return;
                    }

                    if (!confirm("⚠️ هشدار!\nتمام داده‌های فعلی شما پاک شده و با فایل پشتیبان جایگزین می‌شوند.\nآیا مطمئن هستید؟")) {
                        return;
                    }

                    if (data.tasks) localStorage.setItem("tasks", JSON.stringify(data.tasks));
                    if (data.expenses) localStorage.setItem("expenses", JSON.stringify(data.expenses));
                    if (data.notes) localStorage.setItem("notes", JSON.stringify(data.notes));
                    if (data.goals) localStorage.setItem("goals", JSON.stringify(data.goals));
                    if (data.expenseCategories) localStorage.setItem("expenseCategories", JSON.stringify(data.expenseCategories));
                    if (data.budget) localStorage.setItem("budget", data.budget);
                    if (data.theme) localStorage.setItem("theme", data.theme);
                    if (data.unlockedAchievements) localStorage.setItem("unlockedAchievements", JSON.stringify(data.unlockedAchievements));
                    if (data.memoryBest) localStorage.setItem("memoryBest", data.memoryBest);

                    alert("بازیابی با موفقیت انجام شد! ✅\nصفحه دوباره بارگذاری می‌شود.");
                    location.reload();

                } catch (error) {
                    alert("خطا در خواندن فایل! مطمئن شوید فایل یک JSON معتبر است.");
                }
            };

            reader.readAsText(file);
            importFile.value = "";
        });
    }

    // ۳. پاک کردن کل داده‌ها
    if (clearAllBtn) {
        clearAllBtn.addEventListener("click", function() {
            const firstConfirm = confirm("⚠️ آیا مطمئن هستید که می‌خواهید تمام داده‌ها را پاک کنید؟");
            if (!firstConfirm) return;

            const secondConfirm = confirm("این کار قابل بازگشت نیست! (توصیه می‌شود اول پشتیبان بگیرید)\nآیا واقعاً مطمئنید؟");
            if (!secondConfirm) return;

            localStorage.removeItem("tasks");
            localStorage.removeItem("expenses");
            localStorage.removeItem("notes");
            localStorage.removeItem("goals");
            localStorage.removeItem("expenseCategories");
            localStorage.removeItem("budget");
            localStorage.removeItem("lastBackupDate");
            localStorage.removeItem("unlockedAchievements");
            localStorage.removeItem("memoryBest");

            alert("تمام اطلاعات پاک شد.");
            location.reload();
        });
    }
});