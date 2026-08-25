const expressionEl = document.getElementById("expression");
const resultEl = document.getElementById("result");
const modeEl = document.getElementById("mode");
const memoryIndicator = document.getElementById("memoryIndicator");

let expression = "";
let result = "0";
let memory = 0;
let angleMode = "DEG";

let history = JSON.parse(localStorage.getItem("calcHistory") || "[]");

function updateDisplay() {
    expressionEl.textContent = expression;
    resultEl.textContent = result;
    modeEl.textContent = angleMode;

    memoryIndicator.textContent =
        memory !== 0 ? "M" : "";
}

function append(value) {

    if (result !== "0" &&
        expression === "" &&
        !["+", "-", "×", "÷", "^", "%"].includes(value)) {
        result = "0";
    }

    expression += value;
    result = expression;

    updateDisplay();
}

function clearAll() {
    expression = "";
    result = "0";
    updateDisplay();
}

function backspace() {
    expression = expression.slice(0, -1);

    result = expression || "0";

    updateDisplay();
}

function factorial(n) {

    if (n < 0 || !Number.isInteger(n)) {
        throw new Error("Factorial requires positive integer");
    }

    if (n === 0 || n === 1) return 1;

    let output = 1;

    for (let i = 2; i <= n; i++) {
        output *= i;
    }

    return output;
}

function toRadians(value) {
    return angleMode === "DEG"
        ? value * Math.PI / 180
        : value;
}

function evaluateExpression(input) {

    let exp = input;

    exp = exp
        .replaceAll("×", "*")
        .replaceAll("÷", "/")
        .replaceAll("π", "Math.PI")
        .replace(/\be\b/g, "Math.E")
        .replaceAll("√(", "Math.sqrt(");

    exp = exp.replace(/sin\(/g, "SIN(");
    exp = exp.replace(/cos\(/g, "COS(");
    exp = exp.replace(/tan\(/g, "TAN(");
    exp = exp.replace(/log\(/g, "LOG(");
    exp = exp.replace(/ln\(/g, "LN(");

    exp = exp.replace(
        /(\d+(?:\.\d+)?)%/g,
        "($1/100)"
    );

    exp = exp.replace(
        /(\d+(?:\.\d+)?)!/g,
        "FACT($1)"
    );

    exp = exp.replace(
        /(\d+(?:\.\d+)?)\^2/g,
        "($1**2)"
    );

    exp = exp.replace(
        /(\d+(?:\.\d+)?)\^/g,
        "$1**"
    );

    const SIN = x => Math.sin(toRadians(x));
    const COS = x => Math.cos(toRadians(x));
    const TAN = x => Math.tan(toRadians(x));

    const LOG = x => Math.log10(x);
    const LN = x => Math.log(x);

    const FACT = x => factorial(x);

    return Function(
        "SIN",
        "COS",
        "TAN",
        "LOG",
        "LN",
        "FACT",
        `"use strict"; return (${exp})`
    )(SIN, COS, TAN, LOG, LN, FACT);
}

function calculate() {

    if (!expression.trim()) return;

    try {

        const value = evaluateExpression(expression);

        if (!Number.isFinite(value)) {
            throw new Error("Invalid result");
        }

        result = formatNumber(value);

        addHistory(expression, result);

        expression = result;

        updateDisplay();

    } catch (error) {

        resultEl.textContent = "Error";

        setTimeout(() => {
            result = "0";
            expression = "";
            updateDisplay();
        }, 900);
    }
}

function formatNumber(number) {

    if (Math.abs(number) < 1e-12) {
        number = 0;
    }

    return Number(number.toPrecision(14)).toString();
}

function addHistory(exp, res) {

    history.unshift({
        expression: exp,
        result: res,
        time: Date.now()
    });

    history = history.slice(0, 100);

    localStorage.setItem(
        "calcHistory",
        JSON.stringify(history)
    );

    renderHistory();
}

function renderHistory() {

    const list = document.getElementById("historyList");

    if (!history.length) {

        list.innerHTML =
            `<p class="empty-history">لا توجد عمليات بعد</p>`;

        return;
    }

    list.innerHTML = history.map((item, index) => `
        <div class="history-item"
             onclick="useHistory(${index})">

            <div class="history-expression">
                ${escapeHTML(item.expression)}
            </div>

            <div class="history-result">
                = ${escapeHTML(item.result)}
            </div>

        </div>
    `).join("");
}

function useHistory(index) {

    expression = history[index].result;
    result = expression;

    updateDisplay();
}

function clearHistory() {

    history = [];

    localStorage.removeItem("calcHistory");

    renderHistory();
}

function escapeHTML(value) {

    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function memoryAction(action) {

    const current = Number(
        result
    );

    switch (action) {

        case "memory-clear":
            memory = 0;
            break;

        case "memory-recall":
            expression += formatNumber(memory);
            result = expression;
            break;

        case "memory-add":
            if (Number.isFinite(current)) {
                memory += current;
            }
            break;

        case "memory-subtract":
            if (Number.isFinite(current)) {
                memory -= current;
            }
            break;
    }

    updateDisplay();
}

document.querySelectorAll("[data-value]")
    .forEach(button => {

        button.addEventListener("click", () => {

            append(button.dataset.value);

        });

    });

document.querySelectorAll("[data-action]")
    .forEach(button => {

        button.addEventListener("click", () => {

            const action = button.dataset.action;

            if (action === "clear") {
                clearAll();
            }

            else if (action === "backspace") {
                backspace();
            }

            else if (action === "calculate") {
                calculate();
            }

            else {
                memoryAction(action);
            }

        });

    });

document.getElementById("degRad")
    .addEventListener("click", () => {

        angleMode =
            angleMode === "DEG"
                ? "RAD"
                : "DEG";

        updateDisplay();

    });

document.getElementById("themeBtn")
    .addEventListener("click", () => {

        document.body.classList.toggle("light");

        const light =
            document.body.classList.contains("light");

        localStorage.setItem(
            "theme",
            light ? "light" : "dark"
        );

    });

document.getElementById("historyBtn")
    .addEventListener("click", () => {

        document
            .getElementById("historyPanel")
            .classList.toggle("active");

    });

document.getElementById("clearHistory")
    .addEventListener("click", clearHistory);

document.addEventListener("keydown", event => {

    const key = event.key;

    if (
        /^[0-9.]$/.test(key) ||
        ["+", "-", "(", ")", "^", "%"].includes(key)
    ) {
        append(key);
        return;
    }

    if (key === "*") {
        append("×");
        return;
    }

    if (key === "/") {
        event.preventDefault();
        append("÷");
        return;
    }

    if (key === "Enter" || key === "=") {
        calculate();
        return;
    }

    if (key === "Backspace") {
        backspace();
        return;
    }

    if (key === "Escape") {
        clearAll();
    }

});

if (localStorage.getItem("theme") === "light") {
    document.body.classList.add("light");
}

renderHistory();
updateDisplay();