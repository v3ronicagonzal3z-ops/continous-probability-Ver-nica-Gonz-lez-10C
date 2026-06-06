/* ═══════════════════════════════════════════════════════════════
   CONTINUOUS PROBABILITY MODELING — script.js
   C8: Distribution Simulator + Probability Calculator
   C9: Data Modeling with parameter estimation
═══════════════════════════════════════════════════════════════ */

/* ──────────────────────────────────────────────────────────────
   GLOBAL STATE
   currentPDF stores the computed PDF arrays so the probability
   calculator can integrate without recomputing.
────────────────────────────────────────────────────────────── */
let currentPDF = { x: [], y: [], dist: "" };

/* ──────────────────────────────────────────────────────────────
   LABEL UPDATER — shows/hides param3 and relabels inputs
────────────────────────────────────────────────────────────── */
function updateLabels() {
    const dist = document.getElementById("distribution").value;

    const label1 = document.getElementById("label1");
    const label2 = document.getElementById("label2");
    const label3 = document.getElementById("label3");
    const p3     = document.getElementById("param3Container");
    const probType = document.getElementById("probType");

    if (dist === "uniform") {
        p3.style.display = "none";
        label1.textContent = "Lower Bound (a)";
        label2.textContent = "Upper Bound (b)";
    }
    else if (dist === "normal") {
        p3.style.display = "none";
        label1.textContent = "Mean (μ)";
        label2.textContent = "Standard Deviation (σ)";
    }
    else if (dist === "triangular") {
        p3.style.display = "flex";
        label1.textContent = "Minimum (a)";
        label2.textContent = "Maximum (b)";
        label3.textContent = "Mode (c)";
    }
    else if (dist === "linear") {
        p3.style.display = "none";
        label1.textContent = "Minimum (a)";
        label2.textContent = "Maximum (b)";
    }
    else if (dist === "piecewise") {
        p3.style.display = "none";
        label1.textContent = "Minimum (a)";
        label2.textContent = "Maximum (b)";
    }

    // also hide/show upper bound based on prob type
    updateProbFields();
}

/* ──────────────────────────────────────────────────────────────
   SHOW/HIDE upper bound field depending on prob type
────────────────────────────────────────────────────────────── */
function updateProbFields() {
    const type = document.getElementById("probType").value;
    const upperContainer = document.getElementById("upperContainer");
    const lowerLabel     = document.querySelector("#lowerContainer label");

    if (type === "below") {
        upperContainer.style.display = "none";
        lowerLabel.textContent = "Value (a):";
    } else if (type === "above") {
        upperContainer.style.display = "none";
        lowerLabel.textContent = "Value (a):";
    } else {
        upperContainer.style.display = "flex";
        lowerLabel.textContent = "Lower Bound (a):";
    }
}

document.getElementById("probType").addEventListener("change", updateProbFields);

/* ══════════════════════════════════════════════════════════════
   PDF GENERATORS — each returns { x[], y[] }
   All distributions are validated so total area ≈ 1.
══════════════════════════════════════════════════════════════ */

function pdfUniform(a, b) {
    if (b <= a) return { x: [], y: [] };
    const step = (b - a) / 500;
    const x = [], y = [];
    for (let i = a - (b - a) * 0.3; i <= b + (b - a) * 0.3; i += step) {
        x.push(i);
        y.push(i >= a && i <= b ? 1 / (b - a) : 0);
    }
    return { x, y };
}

function pdfNormal(mu, sigma) {
    if (sigma <= 0) return { x: [], y: [] };
    const step = sigma / 100;
    const x = [], y = [];
    for (let i = mu - 5 * sigma; i <= mu + 5 * sigma; i += step) {
        x.push(i);
        const pdf = (1 / (sigma * Math.sqrt(2 * Math.PI))) *
                    Math.exp(-0.5 * Math.pow((i - mu) / sigma, 2));
        y.push(pdf);
    }
    return { x, y };
}

function pdfTriangular(a, b, c) {
    if (b <= a || c < a || c > b) return { x: [], y: [] };
    const step = (b - a) / 500;
    const x = [], y = [];
    for (let i = a - (b - a) * 0.1; i <= b + (b - a) * 0.1; i += step) {
        x.push(i);
        let pdf = 0;
        if (i >= a && i <= c && (c - a) > 0) {
            pdf = (2 * (i - a)) / ((b - a) * (c - a));
        } else if (i > c && i <= b && (b - c) > 0) {
            pdf = (2 * (b - i)) / ((b - a) * (b - c));
        }
        y.push(pdf);
    }
    return { x, y };
}

function pdfLinear(a, b) {
    // Increasing linear PDF: f(x) = 2(x-a)/(b-a)^2  on [a,b]
    // Integral = 1 by construction
    if (b <= a) return { x: [], y: [] };
    const step = (b - a) / 500;
    const x = [], y = [];
    for (let i = a - (b - a) * 0.1; i <= b + (b - a) * 0.1; i += step) {
        x.push(i);
        let pdf = 0;
        if (i >= a && i <= b) {
            pdf = (2 * (i - a)) / Math.pow(b - a, 2);
        }
        y.push(pdf);
    }
    return { x, y };
}

function pdfPiecewise(a, b) {
    // Two-piece uniform: lower half has height h1, upper half h2
    // Chosen so total area = 1: h1*(range/2) + h2*(range/2) = 1
    // Use h1 = 1/3(b-a) and h2 = 5/3(b-a) → area = 1/6 + 5/6 = 1... simpler:
    // h1 = 1/(1.5*(b-a)), h2 = 1/(0.75*(b-a)) but let's keep it clean:
    // h1 * half + h2 * half = 1 → pick h1=0.5/(0.5*(b-a)), h2=1.5/(0.5*(b-a))
    // Simpler: h1 and h2 chosen so h1+h2 areas sum to 1
    // half = (b-a)/2
    // h1*(b-a)/2 + h2*(b-a)/2 = 1  →  (h1+h2)*(b-a)/2 = 1
    // pick h1 = 1/(3*(b-a)/2) * 1  = 2/(3*(b-a))  → area1 = 1/3
    //      h2 = 4/(3*(b-a))                         → area2 = 2/3   → total = 1 ✓
    if (b <= a) return { x: [], y: [] };
    const half = (a + b) / 2;
    const h1 = 2 / (3 * (b - a));   // lower half density
    const h2 = 4 / (3 * (b - a));   // upper half density
    const step = (b - a) / 500;
    const x = [], y = [];
    for (let i = a - (b - a) * 0.1; i <= b + (b - a) * 0.1; i += step) {
        x.push(i);
        let pdf = 0;
        if (i >= a && i < half)  pdf = h1;
        else if (i >= half && i <= b) pdf = h2;
        y.push(pdf);
    }
    return { x, y };
}

/* ══════════════════════════════════════════════════════════════
   NUMERICAL INTEGRATION using trapezoidal rule
   Integrates the currentPDF between lo and hi.
══════════════════════════════════════════════════════════════ */
function integrate(xArr, yArr, lo, hi) {
    let area = 0;
    for (let i = 0; i < xArr.length - 1; i++) {
        const x0 = xArr[i], x1 = xArr[i + 1];
        // only count segments within [lo, hi]
        if (x1 < lo || x0 > hi) continue;
        const a = Math.max(x0, lo);
        const b = Math.min(x1, hi);
        // linearly interpolate y at a and b
        const t0 = (a - x0) / (x1 - x0);
        const t1 = (b - x0) / (x1 - x0);
        const ya = yArr[i] + t0 * (yArr[i + 1] - yArr[i]);
        const yb = yArr[i] + t1 * (yArr[i + 1] - yArr[i]);
        area += 0.5 * (ya + yb) * (b - a);
    }
    return Math.max(0, Math.min(1, area));
}

/* ══════════════════════════════════════════════════════════════
   DRAW GRAPH — computes PDF and plots it
══════════════════════════════════════════════════════════════ */
function drawGraph() {
    const dist   = document.getElementById("distribution").value;
    const param1 = Number(document.getElementById("param1").value);
    const param2 = Number(document.getElementById("param2").value);
    const param3 = Number(document.getElementById("param3").value);

    let result;
    if      (dist === "uniform")    result = pdfUniform(param1, param2);
    else if (dist === "normal")     result = pdfNormal(param1, param2);
    else if (dist === "triangular") result = pdfTriangular(param1, param2, param3);
    else if (dist === "linear")     result = pdfLinear(param1, param2);
    else if (dist === "piecewise")  result = pdfPiecewise(param1, param2);

    currentPDF = { x: result.x, y: result.y, dist };

    const title = {
        uniform:    "Uniform Distribution PDF",
        normal:     "Normal Distribution PDF",
        triangular: "Triangular Distribution PDF",
        linear:     "Linear (Increasing) Distribution PDF",
        piecewise:  "Piecewise Uniform Distribution PDF"
    }[dist];

    Plotly.newPlot("graph",
        [{
            x: result.x,
            y: result.y,
            mode: "lines",
            name: "PDF",
            line: { color: "#8609ac", width: 3 }
        }],
        {
            title,
            xaxis: { title: "x" },
            yaxis: { title: "Probability Density", rangemode: "tozero" },
            margin: { t: 40 }
        }
    );
}

/* ══════════════════════════════════════════════════════════════
   CALCULATE PROBABILITY
   Uses numerical integration on the real PDF curve.
   Also shades the region on the graph.
══════════════════════════════════════════════════════════════ */
function calculateProbability() {
    if (currentPDF.x.length === 0) {
        alert("Please generate the graph first.");
        return;
    }

    const type  = document.getElementById("probType").value;
    const lower = Number(document.getElementById("lowerBound").value);
    const upper = Number(document.getElementById("upperBound").value);

    const xArr = currentPDF.x;
    const yArr = currentPDF.y;

    const xMin = Math.min(...xArr);
    const xMax = Math.max(...xArr);

    let prob, lo, hi, label;

    if (type === "below") {
        lo = xMin; hi = lower;
        prob = integrate(xArr, yArr, lo, hi);
        label = `P(X < ${lower})`;
    } else if (type === "above") {
        lo = lower; hi = xMax;
        prob = integrate(xArr, yArr, lo, hi);
        label = `P(X > ${lower})`;
    } else {
        if (upper <= lower) {
            alert("Upper bound must be greater than lower bound.");
            return;
        }
        lo = lower; hi = upper;
        prob = integrate(xArr, yArr, lo, hi);
        label = `P(${lower} < X < ${upper})`;
    }

    document.getElementById("result").innerHTML =
        `<strong>${label} = ${prob.toFixed(4)}</strong>`;

    // ── Shade the region ──────────────────────────────────────
    // Build shaded trace: only the points within [lo, hi]
    const xShade = [], yShade = [];
    for (let i = 0; i < xArr.length; i++) {
        if (xArr[i] >= lo && xArr[i] <= hi) {
            xShade.push(xArr[i]);
            yShade.push(yArr[i]);
        }
    }
    // Close the polygon at y=0
    if (xShade.length > 0) {
        xShade.unshift(xShade[0]);
        yShade.unshift(0);
        xShade.push(xShade[xShade.length - 1]);
        yShade.push(0);
    }

    Plotly.newPlot("graph",
        [
            {
                x: currentPDF.x,
                y: currentPDF.y,
                mode: "lines",
                name: "PDF",
                line: { color: "#8609ac", width: 3 }
            },
            {
                x: xShade,
                y: yShade,
                fill: "toself",
                type: "scatter",
                mode: "lines",
                name: label,
                line: { color: "rgba(134,9,172,0.0)" },
                fillcolor: "rgba(230,100,255,0.45)"
            }
        ],
        {
            title: currentPDF.dist.toUpperCase() + " Distribution PDF",
            xaxis: { title: "x" },
            yaxis: { title: "Probability Density", rangemode: "tozero" },
            margin: { t: 40 }
        }
    );
}

/* ══════════════════════════════════════════════════════════════
   C9 — DATA MODELING
   Loads CSV, computes statistics, fits chosen distribution,
   overlays fitted PDF on histogram.
══════════════════════════════════════════════════════════════ */
function loadCSV() {
    const file = document.getElementById("csvFile").files[0];
    if (!file) { alert("Please select a CSV file."); return; }

    const reader = new FileReader();
    reader.onload = function (event) {
        const text = event.target.result;
        const rows = text.split(/[\n,;\r]+/);
        const values = [];

        for (let i = 0; i < rows.length; i++) {
            const num = parseFloat(rows[i].trim());
            if (!isNaN(num)) values.push(num);
        }

        if (values.length === 0) {
            alert("No numeric data found in file.");
            return;
        }

        // ── Basic statistics ─────────────────────────────────
        const n    = values.length;
        const sum  = values.reduce((a, b) => a + b, 0);
        const mean = sum / n;

        let variance = 0;
        for (let i = 0; i < n; i++) variance += Math.pow(values[i] - mean, 2);
        variance /= n;
        const stdDev = Math.sqrt(variance);

        const sorted = [...values].sort((a, b) => a - b);
        const dMin   = sorted[0];
        const dMax   = sorted[n - 1];
        const dMode  = estimateMode(values); // estimated mode

        // ── Fit chosen distribution ──────────────────────────
        const fitDist = document.getElementById("fitDistribution").value;
        let fitted, paramHTML, interpretation;

        if (fitDist === "normal") {
            fitted = pdfNormal(mean, stdDev);
            paramHTML = `<b>μ (mean):</b> ${mean.toFixed(4)} &nbsp;|&nbsp;
                         <b>σ (std dev):</b> ${stdDev.toFixed(4)}`;
            interpretation = interpretFit("normal", values, mean, stdDev);
        }
        else if (fitDist === "uniform") {
            fitted = pdfUniform(dMin, dMax);
            paramHTML = `<b>a (min):</b> ${dMin.toFixed(4)} &nbsp;|&nbsp;
                         <b>b (max):</b> ${dMax.toFixed(4)}`;
            interpretation = interpretFit("uniform", values, dMin, dMax);
        }
        else if (fitDist === "triangular") {
            fitted = pdfTriangular(dMin, dMax, dMode);
            paramHTML = `<b>a (min):</b> ${dMin.toFixed(4)} &nbsp;|&nbsp;
                         <b>b (max):</b> ${dMax.toFixed(4)} &nbsp;|&nbsp;
                         <b>c (mode):</b> ${dMode.toFixed(4)}`;
            interpretation = interpretFit("triangular", values, dMin, dMax);
        }
        else if (fitDist === "linear") {
            fitted = pdfLinear(dMin, dMax);
            paramHTML = `<b>a (min):</b> ${dMin.toFixed(4)} &nbsp;|&nbsp;
                         <b>b (max):</b> ${dMax.toFixed(4)}`;
            interpretation = interpretFit("linear", values, dMin, dMax);
        }
        else if (fitDist === "piecewise") {
            fitted = pdfPiecewise(dMin, dMax);
            paramHTML = `<b>a (min):</b> ${dMin.toFixed(4)} &nbsp;|&nbsp;
                         <b>b (max):</b> ${dMax.toFixed(4)} &nbsp;|&nbsp;
                         <b>midpoint:</b> ${((dMin+dMax)/2).toFixed(4)}`;
            interpretation = interpretFit("piecewise", values, dMin, dMax);
        }

        // ── Scale fitted PDF to match histogram frequency ────
        // Histogram bin width ≈ (max-min)/sqrt(n)  (Sturges heuristic)
        const nbins     = Math.max(5, Math.ceil(Math.sqrt(n)));
        const binWidth  = (dMax - dMin) / nbins;
        const scaleFactor = n * binWidth;   // convert density → count

        const fittedScaled = fitted.y.map(v => v * scaleFactor);

        // ── Display info ─────────────────────────────────────
        document.getElementById("datasetInfo").innerHTML = `
            <div class="stat-grid">
                <div class="stat-box">
                    <span class="stat-label">Observations</span>
                    <span class="stat-value">${n}</span>
                </div>
                <div class="stat-box">
                    <span class="stat-label">Mean (μ)</span>
                    <span class="stat-value">${mean.toFixed(4)}</span>
                </div>
                <div class="stat-box">
                    <span class="stat-label">Std Dev (σ)</span>
                    <span class="stat-value">${stdDev.toFixed(4)}</span>
                </div>
                <div class="stat-box">
                    <span class="stat-label">Min</span>
                    <span class="stat-value">${dMin.toFixed(4)}</span>
                </div>
                <div class="stat-box">
                    <span class="stat-label">Max</span>
                    <span class="stat-value">${dMax.toFixed(4)}</span>
                </div>
                <div class="stat-box">
                    <span class="stat-label">Fitted Model</span>
                    <span class="stat-value">${fitDist.charAt(0).toUpperCase()+fitDist.slice(1)}</span>
                </div>
            </div>
            <div class="param-box">
                <b>Estimated Parameters:</b> ${paramHTML}
            </div>
        `;

        document.getElementById("fitInterpretation").innerHTML = `
            <div class="interp-box">
                <b>📝 Fit Interpretation:</b> ${interpretation}
            </div>
        `;

        // ── Plot histogram + fitted PDF ───────────────────────
        Plotly.newPlot("histogram",
            [
                {
                    x: values,
                    type: "histogram",
                    name: "Data (Histogram)",
                    nbinsx: nbins,
                    marker: { color: "rgba(134,9,172,0.55)", line: { color: "#8609ac", width: 1 } }
                },
                {
                    x: fitted.x,
                    y: fittedScaled,
                    type: "scatter",
                    mode: "lines",
                    name: fitDist.charAt(0).toUpperCase() + fitDist.slice(1) + " Fit",
                    line: { color: "#e040fb", width: 3 }
                }
            ],
            {
                title: "Dataset Histogram with Fitted PDF",
                xaxis: { title: "Value" },
                yaxis: { title: "Frequency" },
                legend: { x: 0.7, y: 0.95 },
                margin: { t: 40 }
            }
        );
    };
    reader.readAsText(file);
}

/* ──────────────────────────────────────────────────────────────
   HELPER: estimate mode from data (most frequent bin center)
────────────────────────────────────────────────────────────── */
function estimateMode(values) {
    const n     = values.length;
    const nbins = Math.max(5, Math.ceil(Math.sqrt(n)));
    const lo    = Math.min(...values);
    const hi    = Math.max(...values);
    const bw    = (hi - lo) / nbins;
    const bins  = new Array(nbins).fill(0);

    for (const v of values) {
        let idx = Math.floor((v - lo) / bw);
        if (idx >= nbins) idx = nbins - 1;
        bins[idx]++;
    }

    const maxIdx = bins.indexOf(Math.max(...bins));
    return lo + (maxIdx + 0.5) * bw;
}

/* ──────────────────────────────────────────────────────────────
   HELPER: fit interpretation text
────────────────────────────────────────────────────────────── */
function interpretFit(dist, values, p1, p2) {
    const n   = values.length;
    const mean = values.reduce((a, b) => a + b, 0) / n;
    let variance = 0;
    for (const v of values) variance += Math.pow(v - mean, 2);
    const sd = Math.sqrt(variance / n);

    // Skewness (approximate)
    let skew = 0;
    for (const v of values) skew += Math.pow((v - mean) / sd, 3);
    skew = skew / n;

    const descriptions = {
        uniform: `The Uniform model assumes all values between ${p1.toFixed(2)} and ${p2.toFixed(2)} are equally likely.
                  ${Math.abs(skew) < 0.5
                    ? "The data appears roughly symmetric, which is consistent with a uniform fit."
                    : "However, the data shows noticeable skew (≈ " + skew.toFixed(2) + "), suggesting the uniform model may not capture the shape well."}`,

        normal: `The Normal model is fitted with μ ≈ ${mean.toFixed(2)} and σ ≈ ${sd.toFixed(2)}.
                 ${Math.abs(skew) < 0.5
                    ? "The data is approximately symmetric, supporting a normal distribution."
                    : "The data shows skewness ≈ " + skew.toFixed(2) + "; a normal model may underestimate the tail behaviour."}`,

        triangular: `The Triangular model uses min, max, and estimated mode.
                     It is useful when data has a clear peak.
                     ${Math.abs(skew) < 1
                        ? "The moderate skewness suggests this may be a reasonable fit."
                        : "The high skewness (" + skew.toFixed(2) + ") may limit accuracy."}`,

        linear: `The increasing Linear model concentrates probability near the upper end of the range [${p1.toFixed(2)}, ${p2.toFixed(2)}].
                 ${skew > 0.3
                    ? "The positive skew of the data (≈ " + skew.toFixed(2) + ") is consistent with an increasing linear shape."
                    : "The data does not appear strongly right-skewed, so a linear fit may not be ideal."}`,

        piecewise: `The Piecewise Uniform model splits [${p1.toFixed(2)}, ${p2.toFixed(2)}] into two intervals with different densities.
                    ${skew > 0.2
                        ? "The rightward skew suggests the upper half has higher concentration, which the piecewise model can capture."
                        : "The distribution appears relatively symmetric; a piecewise model may still approximate it reasonably."}`
    };

    return descriptions[dist] || "No interpretation available.";
}

/* ══════════════════════════════════════════════════════════════
   INIT
══════════════════════════════════════════════════════════════ */
updateLabels();
drawGraph();