// ===== متغیرها =====
const passwordOutput = document.getElementById("passwordOutput");
const copyBtn = document.getElementById("copyBtn");
const lengthInput = document.getElementById("lengthInput");
const lengthValue = document.getElementById("lengthValue");
const uppercaseCheck = document.getElementById("uppercase");
const lowercaseCheck = document.getElementById("lowercase");
const numbersCheck = document.getElementById("numbers");
const symbolsCheck = document.getElementById("symbols");
const generateBtn = document.getElementById("generateBtn");
const strengthLabel = document.getElementById("strengthLabel");

// پیدا کردن نوار قدرت — اگر نبود، می‌سازیم
let strengthFill = document.getElementById("strengthFill");
if (!strengthFill) {
    // اگر وجود ندارد، از دکمه‌های اطراف پیدا می‌کنیم
    const bar = document.querySelector("#strengthLabel")?.closest("div")?.querySelector("div div");
    if (bar) strengthFill = bar;
}

const CHARS = {
    uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    lowercase: "abcdefghijklmnopqrstuvwxyz",
    numbers: "0123456789",
    symbols: "!@#$%^&*()_+-=[]{}|;:,.<>?"
};

// ===== توابع =====
function secureRandom(max) {
    const array = new Uint32Array(1);
    crypto.getRandomValues(array);
    return array[0] % max;
}

function generatePassword() {
    const length = Number(lengthInput.value);
    let chars = "";
    if (uppercaseCheck.checked) chars += CHARS.uppercase;
    if (lowercaseCheck.checked) chars += CHARS.lowercase;
    if (numbersCheck.checked) chars += CHARS.numbers;
    if (symbolsCheck.checked) chars += CHARS.symbols;

    if (chars === "") {
        passwordOutput.textContent = "یه گزینه انتخاب کن!";
        updateStrength(0, length);
        return;
    }

    let password = "";
    for (let i = 0; i < length; i++) {
        password += chars[secureRandom(chars.length)];
    }
    passwordOutput.textContent = password;
    updateStrength(chars.length, length);
}

function updateStrength(charsetSize, length) {
    const entropy = length * Math.log2(charsetSize || 1);
    let percent = 0;
    let level = "";
    let label = "";

    if (entropy < 40) {
        percent = 30;
        level = "weak";
        label = "ضعیف";
    } else if (entropy < 70) {
        percent = 60;
        level = "medium";
        label = "متوسط";
    } else {
        percent = 100;
        level = "strong";
        label = "قوی";
    }

    // اعمال مستقیم روی style — بدون اتکا به CSS
    if (strengthFill) {
        strengthFill.className = "strength-fill " + level;
        strengthFill.style.width = percent + "%";
        strengthFill.style.height = "100%";
        strengthFill.style.borderRadius = "4px";
        strengthFill.style.transition = "all 0.3s ease";
        if (level === "weak") strengthFill.style.background = "#ff3b30";
        else if (level === "medium") strengthFill.style.background = "#ff9500";
        else strengthFill.style.background = "#34c759";
    }

    if (strengthLabel) {
        strengthLabel.className = "strength-label " + level;
        strengthLabel.textContent = "قدرت رمز: " + label;
        strengthLabel.style.color = level === "weak" ? "#ff3b30" : level === "medium" ? "#ff9500" : "#34c759";
    }
}

function copyPassword() {
    const text = passwordOutput.textContent;
    if (!text || text === "-" || text === "یه گزینه انتخاب کن!") return;

    navigator.clipboard.writeText(text).then(function() {
        copyBtn.textContent = "✓";
        copyBtn.classList.add("copied");
        setTimeout(function() {
            copyBtn.textContent = "📋";
            copyBtn.classList.remove("copied");
        }, 1500);
    }).catch(function() {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        try { document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(textarea);
    });
}

// ===== شروع نهایی =====
document.addEventListener("DOMContentLoaded", function() {
    if (typeof initCommon === 'function') initCommon();
    if (typeof initThemeAndSidebar === 'function') initThemeAndSidebar();

    generatePassword();

    lengthInput.addEventListener("input", function() {
        lengthValue.textContent = lengthInput.value;
        generatePassword();
    });

    [uppercaseCheck, lowercaseCheck, numbersCheck, symbolsCheck].forEach(function(checkbox) {
        checkbox.addEventListener("change", generatePassword);
    });

    generateBtn.addEventListener("click", generatePassword);
    copyBtn.addEventListener("click", copyPassword);
});