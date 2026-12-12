/**
 * SVG Chart & Gauge Renderers
 * Crisp, zero-dependency industrial SCADA visualizations matching the reference.
 */
window.RAILWAY_CHARTS = (() => {
    const SVG_NS = "http://www.w3.org/2000/svg";

    function el(tag, attrs = {}, textContent = null) {
        const node = document.createElementNS(SVG_NS, tag);
        for (const [k, v] of Object.entries(attrs)) {
            node.setAttribute(k, String(v));
        }
        if (textContent !== null) node.textContent = textContent;
        return node;
    }

    function polarToCartesian(cx, cy, r, angleDeg) {
        const rad = ((angleDeg - 90) * Math.PI) / 180;
        return {
            x: cx + r * Math.cos(rad),
            y: cy + r * Math.sin(rad)
        };
    }

    function describeArc(cx, cy, r, startAngle, endAngle) {
        const start = polarToCartesian(cx, cy, r, endAngle);
        const end = polarToCartesian(cx, cy, r, startAngle);
        const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
        return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
    }

    /**
     * Semi-circular 240-deg arc gauge (matching Temperature/RPM/Vibration gauges in reference)
     */
    function renderArcGauge(svg, { value, min = 0, max = 200, color = "#38bdf8", threshold = null, invalid = false }) {
        svg.innerHTML = "";
        const cx = 60, cy = 54, r = 42;
        const startA = -120, endA = 120;

        // Track
        svg.appendChild(el("path", {
            d: describeArc(cx, cy, r, startA, endA),
            fill: "none",
            stroke: "#1a2b3d",
            "stroke-width": 9,
            "stroke-linecap": "round"
        }));

        // Optional threshold tick (e.g., 25 cm arrival threshold)
        if (threshold !== null && max > min) {
            const tRatio = Math.max(0, Math.min(1, (threshold - min) / (max - min)));
            const tAngle = startA + tRatio * (endA - startA);
            const p1 = polarToCartesian(cx, cy, r - 7, tAngle);
            const p2 = polarToCartesian(cx, cy, r + 7, tAngle);
            svg.appendChild(el("line", {
                x1: p1.x.toFixed(2), y1: p1.y.toFixed(2),
                x2: p2.x.toFixed(2), y2: p2.y.toFixed(2),
                stroke: "#f4b942",
                "stroke-width": 1.75
            }));
        }

        if (!invalid && typeof value === "number" && !Number.isNaN(value)) {
            const ratio = Math.max(0, Math.min(1, (value - min) / (max - min)));
            const valAngle = startA + ratio * (endA - startA);
            if (ratio > 0.01) {
                svg.appendChild(el("path", {
                    d: describeArc(cx, cy, r, startA, valAngle),
                    fill: "none",
                    stroke: color,
                    "stroke-width": 9,
                    "stroke-linecap": "round"
                }));
            } else {
                const pt = polarToCartesian(cx, cy, r, startA);
                svg.appendChild(el("circle", {
                    cx: pt.x.toFixed(2),
                    cy: pt.y.toFixed(2),
                    r: 4.5,
                    fill: color
                }));
            }
        }
    }

    /**
     * Mini sparkline for the KPI tile background (matching Messages/s in reference)
     */
    function renderSparkline(svg, values, color = "#38bdf8") {
        svg.innerHTML = "";
        if (!values || values.length < 2) return;

        const w = 220, h = 44;
        const max = Math.max(...values, 1);
        const min = Math.min(...values, 0);
        const span = max - min || 1;

        const pts = values.map((v, i) => {
            const x = (i / (values.length - 1)) * w;
            const y = h - 4 - ((v - min) / span) * (h - 10);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
        });

        const defs = el("defs");
        const grad = el("linearGradient", { id: "sparkGrad", x1: "0", y1: "0", x2: "0", y2: "1" });
        grad.appendChild(el("stop", { offset: "0%", "stop-color": color, "stop-opacity": "0.35" }));
        grad.appendChild(el("stop", { offset: "100%", "stop-color": color, "stop-opacity": "0.02" }));
        defs.appendChild(grad);
        svg.appendChild(defs);

        const areaD = `M 0,${h} L ${pts.join(" L ")} L ${w},${h} Z`;
        svg.appendChild(el("path", { d: areaD, fill: "url(#sparkGrad)" }));
        svg.appendChild(el("polyline", {
            points: pts.join(" "),
            fill: "none",
            stroke: color,
            "stroke-width": "1.5",
            "stroke-opacity": "0.85"
        }));
    }

    /**
     * Ultrasonic Distance Area Chart (with 25 cm threshold & timeout markers)
     */
    function renderDistanceChart(svg, timestamps, values, timeoutIndices = [], thresholdCm = 25) {
        svg.innerHTML = "";
        const W = 560, H = 200;
        const pad = { top: 14, right: 16, bottom: 26, left: 46 };
        const plotW = W - pad.left - pad.right;
        const plotH = H - pad.top - pad.bottom;

        const validVals = values.filter(v => typeof v === "number");
        const yMax = Math.max(100, Math.ceil((Math.max(...validVals, 80) + 15) / 25) * 25);
        const yMin = 0;

        const yScale = (v) => pad.top + plotH - ((v - yMin) / (yMax - yMin)) * plotH;
        const xScale = (i) => pad.left + (i / Math.max(1, values.length - 1)) * plotW;

        // Horizontal gridlines & Y labels
        const steps = 4;
        for (let s = 0; s <= steps; s++) {
            const val = yMin + (s / steps) * (yMax - yMin);
            const y = yScale(val);
            svg.appendChild(el("line", {
                x1: pad.left, y1: y.toFixed(1), x2: W - pad.right, y2: y.toFixed(1),
                stroke: "#18283a", "stroke-width": 1, "stroke-dasharray": s === 0 ? "none" : "3 3"
            }));
            svg.appendChild(el("text", {
                x: pad.left - 8, y: (y + 3.5).toFixed(1),
                fill: "#7c93ab", "font-size": "10", "text-anchor": "end", "font-family": "var(--font-mono)"
            }, `${Math.round(val)} cm`));
        }

        // 25 cm arrival arming threshold line
        const threshY = yScale(thresholdCm);
        svg.appendChild(el("line", {
            x1: pad.left, y1: threshY.toFixed(1), x2: W - pad.right, y2: threshY.toFixed(1),
            stroke: "#f4b942", "stroke-width": 1.25, "stroke-dasharray": "5 4", "stroke-opacity": "0.8"
        }));
        svg.appendChild(el("text", {
            x: W - pad.right - 4, y: (threshY - 5).toFixed(1),
            fill: "#f4b942", "font-size": "9.5", "text-anchor": "end"
        }, `${thresholdCm} cm arming`));

        // Gradient (unique per svg element id, matching #332441 measured area fill)
        const gradId = `distAreaGrad-${svg.id || "default"}`;
        const defs = el("defs");
        const grad = el("linearGradient", { id: gradId, x1: "0", y1: "0", x2: "0", y2: "1" });
        grad.appendChild(el("stop", { offset: "0%", "stop-color": "#332441", "stop-opacity": "0.95" }));
        grad.appendChild(el("stop", { offset: "100%", "stop-color": "#332441", "stop-opacity": "0.18" }));
        defs.appendChild(grad);
        svg.appendChild(defs);

        // Plot contiguous valid segments
        if (values.length === 0) {
            svg.appendChild(el("text", {
                x: (pad.left + plotW / 2).toFixed(1),
                y: (pad.top + plotH / 2 + 4).toFixed(1),
                fill: "#7f8b99",
                "font-size": "12",
                "text-anchor": "middle"
            }, "Waiting for live telemetry..."));
            return;
        }

        let segment = [];
        const flushSegment = () => {
            if (segment.length === 0) return;
            const pts = segment.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`);
            if (segment.length > 1) {
                const first = segment[0];
                const last = segment[segment.length - 1];
                const areaD = `M ${first.x.toFixed(1)},${(pad.top + plotH).toFixed(1)} L ${pts.join(" L ")} L ${last.x.toFixed(1)},${(pad.top + plotH).toFixed(1)} Z`;
                svg.appendChild(el("path", { d: areaD, fill: `url(#${gradId})` }));
                svg.appendChild(el("polyline", {
                    points: pts.join(" "), fill: "none", stroke: "#c084fc", "stroke-width": "2"
                }));
            }
            segment.forEach(p => {
                svg.appendChild(el("circle", { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: 2.5, fill: "#e9d5ff" }));
            });
            segment = [];
        };

        values.forEach((v, i) => {
            if (typeof v === "number") {
                segment.push({ x: xScale(i), y: yScale(v) });
            } else {
                flushSegment();
            }
        });
        flushSegment();

        // Timeout markers (explicitly separated from 0 cm)
        timeoutIndices.forEach(idx => {
            if (idx >= 0 && idx < values.length) {
                const x = xScale(idx);
                svg.appendChild(el("line", {
                    x1: x.toFixed(1), y1: pad.top, x2: x.toFixed(1), y2: pad.top + plotH,
                    stroke: "#f4b942", "stroke-width": 1, "stroke-dasharray": "2 2", "stroke-opacity": "0.55"
                }));
                svg.appendChild(el("circle", {
                    cx: x.toFixed(1), cy: (pad.top + 8).toFixed(1), r: 3.5,
                    fill: "#f4b942", stroke: "#060d16", "stroke-width": 1
                }));
            }
        });

        // X-axis timestamps (every 2nd tick)
        if (timestamps.length === 0) {
            svg.appendChild(el("text", {
                x: (pad.left + plotW / 2).toFixed(1),
                y: (pad.top + plotH / 2 + 4).toFixed(1),
                fill: "#7f8b99",
                "font-size": "12",
                "text-anchor": "middle"
            }, "Waiting for live telemetry..."));
            return;
        }

        timestamps.forEach((ts, i) => {
            if (i % 2 === 0 || i === timestamps.length - 1) {
                svg.appendChild(el("text", {
                    x: xScale(i).toFixed(1), y: H - 6,
                    fill: "#7c93ab", "font-size": "10", "text-anchor": "middle", "font-family": "var(--font-mono)"
                }, ts));
            }
        });
    }

    /**
     * Digital Step Timeline Chart (IR1, IR2, Gate Commanded)
     */
    function renderTimelineChart(svg, timestamps, series) {
        svg.innerHTML = "";
        const W = 560, H = 200;
        const pad = { top: 14, right: 16, bottom: 26, left: 46 };
        const plotW = W - pad.left - pad.right;
        const plotH = H - pad.top - pad.bottom;

        const xScale = (i) => pad.left + (i / Math.max(1, timestamps.length - 1)) * plotW;

        // 4 horizontal lanes (IR1, IR2, IR3, Gate)
        const lanes = [
            { label: "IR1", yBase: pad.top + plotH * 0.21, h: 20, data: series.ir1 || [], color: "#38bdf8" },
            { label: "IR2", yBase: pad.top + plotH * 0.45, h: 20, data: series.ir2 || [], color: "#35d6d0" },
            { label: "IR3", yBase: pad.top + plotH * 0.69, h: 20, data: series.ir3 || [], color: "#a855f7" },
            { label: "GATE", yBase: pad.top + plotH * 0.93, h: 20, data: series.gate || [], color: "#33c481" }
        ];

        lanes.forEach((lane) => {
            // Baseline
            svg.appendChild(el("line", {
                x1: pad.left, y1: lane.yBase.toFixed(1), x2: W - pad.right, y2: lane.yBase.toFixed(1),
                stroke: "#18283a", "stroke-width": 1, "stroke-dasharray": "3 3"
            }));
            svg.appendChild(el("text", {
                x: pad.left - 8, y: (lane.yBase - 6).toFixed(1),
                fill: "#7c93ab", "font-size": "10", "text-anchor": "end", "font-family": "var(--font-mono)"
            }, lane.label));

            // Step path
            let d = "";
            let prevX = null, prevY = null;
            lane.data.forEach((val, i) => {
                if (val === null || val === undefined) {
                    prevX = null;
                    return;
                }
                const x = xScale(i);
                const y = lane.yBase - (val ? lane.h : 0);
                if (prevX === null) {
                    d += `M ${x.toFixed(1)},${y.toFixed(1)} `;
                } else {
                    d += `L ${x.toFixed(1)},${prevY.toFixed(1)} L ${x.toFixed(1)},${y.toFixed(1)} `;
                }
                prevX = x;
                prevY = y;
            });

            if (d) {
                svg.appendChild(el("path", {
                    d, fill: "none", stroke: lane.color, "stroke-width": 1.85
                }));
            }
        });

        if (timestamps.length === 0) {
            svg.appendChild(el("text", {
                x: (pad.left + plotW / 2).toFixed(1),
                y: (pad.top + plotH / 2 + 4).toFixed(1),
                fill: "#7f8b99",
                "font-size": "12",
                "text-anchor": "middle"
            }, "Waiting for live telemetry..."));
            return;
        }

        timestamps.forEach((ts, i) => {
            if (i % 2 === 0 || i === timestamps.length - 1) {
                svg.appendChild(el("text", {
                    x: xScale(i).toFixed(1), y: H - 6,
                    fill: "#7c93ab", "font-size": "10", "text-anchor": "middle", "font-family": "var(--font-mono)"
                }, ts));
            }
        });
    }

    function attachChartHover(svg, tooltipEl, timestamps, formatter) {
        if (!svg || !tooltipEl) return;
        const W = 560, padLeft = 46, padRight = 16;
        const plotW = W - padLeft - padRight;

        // Vertical crosshair line inside SVG
        let guide = svg.querySelector(".hover-guide");
        if (!guide) {
            guide = el("line", {
                class: "hover-guide",
                x1: 0, y1: 14, x2: 0, y2: 174,
                stroke: "#35d6d0", "stroke-width": 1, "stroke-dasharray": "3 3",
                "stroke-opacity": "0.7", style: "display:none"
            });
            svg.appendChild(guide);
        }

        svg.onmousemove = (e) => {
            const rect = svg.getBoundingClientRect();
            const relX = ((e.clientX - rect.left) / rect.width) * W;
            const ratio = Math.max(0, Math.min(1, (relX - padLeft) / plotW));
            const idx = Math.round(ratio * Math.max(0, timestamps.length - 1));
            const snapX = padLeft + (idx / Math.max(1, timestamps.length - 1)) * plotW;

            guide.setAttribute("x1", snapX.toFixed(1));
            guide.setAttribute("x2", snapX.toFixed(1));
            guide.style.display = "block";

            tooltipEl.textContent = formatter(idx, timestamps[idx]);
            tooltipEl.style.display = "block";
            const pxX = (snapX / W) * rect.width;
            const flipLeft = pxX > rect.width * 0.68;
            tooltipEl.style.left = flipLeft ? `${Math.max(8, pxX - tooltipEl.offsetWidth - 10)}px` : `${pxX + 10}px`;
            tooltipEl.style.top = "12px";
        };

        svg.onmouseleave = () => {
            guide.style.display = "none";
            tooltipEl.style.display = "none";
        };
    }

    return {
        renderArcGauge,
        renderSparkline,
        renderDistanceChart,
        renderTimelineChart,
        attachChartHover
    };
})();
