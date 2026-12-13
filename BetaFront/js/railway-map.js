/**
 * Railway Control Center — Circular Miniature Track Schematic
 * Reads component positions from RAILWAY_CONFIG.track (never hardcoded).
 * Obeys ANTIGRAVITY.md position rule: never animates a train continuously
 * without real position telemetry; displays Last detected at IR1/IR2 or Unknown.
 */
window.RAILWAY_MAP = (() => {
    const SVG_NS = "http://www.w3.org/2000/svg";

    function el(tag, attrs = {}, textContent = null) {
        const node = document.createElementNS(SVG_NS, tag);
        for (const [k, v] of Object.entries(attrs)) {
            node.setAttribute(k, String(v));
        }
        if (textContent !== null) node.textContent = textContent;
        return node;
    }

    function polar(cx, cy, r, deg) {
        const rad = ((deg - 90) * Math.PI) / 180;
        return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
    }

    function getComponentLiveStatus(compId, scenario) {
        if (!scenario.espOnline) {
            return { state: "OFFLINE", color: "#ef5555", detail: "No ESP32 heartbeat" };
        }
        switch (compId) {
            case "ultrasonic":
                if (scenario.ultrasonic.timeout) return { state: "TIMEOUT", color: "#f4b942", detail: "pulseIn() = 0 (Invalid)" };
                if (!scenario.ultrasonic.valid || typeof scenario.ultrasonic.distanceCm !== "number") {
                    return { state: "UNKNOWN", color: "#7f8b99", detail: "No valid reading yet" };
                }
                if (scenario.ultrasonic.distanceCm < window.RAILWAY_CONFIG.thresholds.ultrasonicArrivalCm) {
                    return { state: `${scenario.ultrasonic.distanceCm.toFixed(1)} cm (ARMED)`, color: "#f4b942", detail: "Below 25 cm threshold" };
                }
                return { state: `${scenario.ultrasonic.distanceCm.toFixed(1)} cm`, color: "#33c481", detail: "Valid echo" };
            case "ir1":
                if (scenario.ir1.detected === null) return { state: "UNKNOWN", color: "#7f8b99", detail: "No data yet" };
                return scenario.ir1.detected
                    ? { state: "DETECTED (LOW)", color: "#f4b942", detail: `Changed ${scenario.ir1.lastChange}` }
                    : { state: "CLEAR (HIGH)", color: "#33c481", detail: `Changed ${scenario.ir1.lastChange}` };
            case "ir2":
                if (scenario.ir2.detected === null) return { state: "UNKNOWN", color: "#7f8b99", detail: "No data yet" };
                return scenario.ir2.detected
                    ? { state: "DETECTED (LOW)", color: "#38bdf8", detail: `Changed ${scenario.ir2.lastChange}` }
                    : { state: "CLEAR (HIGH)", color: "#33c481", detail: `Changed ${scenario.ir2.lastChange}` };
            case "ir3":
                if (!scenario.ir3 || scenario.ir3.detected === null) return { state: "UNKNOWN", color: "#7f8b99", detail: "No data yet" };
                return scenario.ir3.detected
                    ? { state: "DETECTED (LOW)", color: "#a855f7", detail: `Changed ${scenario.ir3.lastChange}` }
                    : { state: "CLEAR (HIGH)", color: "#33c481", detail: `Changed ${scenario.ir3.lastChange}` };
            case "gate":
                if (scenario.gate.commandedState === "UNKNOWN") return { state: "UNKNOWN", color: "#7f8b99", detail: "No status yet" };
                return scenario.gate.commandedState === "CLOSED"
                    ? { state: "CLOSED (0° cmd)", color: "#f4b942", detail: "Commanded only" }
                    : { state: "OPEN (180° cmd)", color: "#33c481", detail: "Commanded only" };
            case "signal":
                if (scenario.signal === "RED") return { state: "RED", color: "#ef5555", detail: "Signal RED" };
                if (scenario.signal === "YELLOW") return { state: "YELLOW", color: "#f4b942", detail: "Signal YELLOW" };
                if (scenario.signal === "GREEN") return { state: "GREEN", color: "#33c481", detail: "Signal GREEN" };
                return { state: "UNKNOWN", color: "#7f8b99", detail: "No status yet" };
            case "buzzer":
            default:
                if (scenario.buzzerActive === null) return { state: "UNKNOWN", color: "#7f8b99", detail: "No status yet" };
                return scenario.buzzerActive
                    ? { state: "ACTIVE (720 Hz)", color: "#f4b942", detail: "350ms ON / 100ms OFF" }
                    : { state: "INACTIVE", color: "#7b8fa6", detail: "Silent" };
        }
    }

    function render(svg, scenario, selectedId, onSelect, options = {}) {
        svg.innerHTML = "";
        const cx = 260, cy = 230, r = 148;
        const zoom = options.zoom || 1;
        const showZones = options.showZones !== false;

        if (zoom === 1) {
            svg.style.width = "100%";
            svg.style.maxWidth = "520px";
        } else {
            svg.style.width = `${Math.round(520 * zoom)}px`;
            svg.style.maxWidth = "none";
        }

        const rootG = el("g");
        svg.appendChild(rootG);

        // Subtle coordinate grid rings
        if (showZones) {
            [80, 148, 205].forEach(ringR => {
                rootG.appendChild(el("circle", {
                    cx, cy, r: ringR, fill: "none",
                    stroke: "#112031", "stroke-width": 1, "stroke-dasharray": "4 5"
                }));
            });
        }

        // Crosshairs
        rootG.appendChild(el("line", { x1: cx, y1: 18, x2: cx, y2: 442, stroke: "#0e1b2a", "stroke-width": 1 }));
        rootG.appendChild(el("line", { x1: 30, y1: cy, x2: 490, y2: cy, stroke: "#0e1b2a", "stroke-width": 1 }));

        // Track sleepers (ties) around circular track
        for (let deg = 0; deg < 360; deg += 7.5) {
            const p1 = polar(cx, cy, r - 11, deg);
            const p2 = polar(cx, cy, r + 11, deg);
            rootG.appendChild(el("line", {
                x1: p1.x.toFixed(1), y1: p1.y.toFixed(1),
                x2: p2.x.toFixed(1), y2: p2.y.toFixed(1),
                stroke: "#1d2e42", "stroke-width": 2.4
            }));
        }

        // Two concentric miniature rails
        rootG.appendChild(el("circle", { cx, cy, r: r - 6, fill: "none", stroke: "#47627e", "stroke-width": 2.2 }));
        rootG.appendChild(el("circle", { cx, cy, r: r + 6, fill: "none", stroke: "#47627e", "stroke-width": 2.2 }));

        // Center telemetry hub label
        rootG.appendChild(el("text", {
            x: cx, y: cy - 16, fill: "#7f8b99", "font-size": "10",
            "text-anchor": "middle", "letter-spacing": "0.1em"
        }, "MINIATURE CIRCULAR TRACK"));
        rootG.appendChild(el("text", {
            x: cx, y: cy + 4, fill: "#cbccd1", "font-size": "13", "font-weight": "600",
            "text-anchor": "middle"
        }, scenario.positionSummary.toUpperCase()));
        rootG.appendChild(el("text", {
            x: cx, y: cy + 22, fill: "#7f8b99", "font-size": "10.5",
            "text-anchor": "middle"
        }, "Dimensions: Unconfirmed (Configurable)"));

        // Ultrasonic detection zone cone & line (when Zones enabled)
        const usComp = window.RAILWAY_CONFIG.track.components.find(c => c.id === "ultrasonic");
        if (usComp && showZones) {
            const usPos = polar(cx, cy, r * usComp.radialOffset, usComp.angleDeg);
            const targetPos = polar(cx, cy, r, usComp.angleDeg);
            const coneLeft = polar(cx, cy, r - 16, usComp.angleDeg - 10);
            const coneRight = polar(cx, cy, r - 16, usComp.angleDeg + 10);
            rootG.appendChild(el("polygon", {
                points: `${usPos.x.toFixed(1)},${usPos.y.toFixed(1)} ${coneLeft.x.toFixed(1)},${coneLeft.y.toFixed(1)} ${coneRight.x.toFixed(1)},${coneRight.y.toFixed(1)}`,
                fill: scenario.ultrasonic.timeout ? "#f4b942" : "#38bdf8",
                "fill-opacity": "0.10"
            }));
            rootG.appendChild(el("line", {
                x1: usPos.x.toFixed(1), y1: usPos.y.toFixed(1),
                x2: targetPos.x.toFixed(1), y2: targetPos.y.toFixed(1),
                stroke: scenario.ultrasonic.timeout ? "#f4b942" : "#38bdf8",
                "stroke-width": 1.5, "stroke-dasharray": "3 3", "stroke-opacity": "0.7"
            }));
        }

        // Train marker ONLY at IR1, IR2, or IR3 when explicitly detected there (no fake continuous motion)
        if (scenario.espOnline && (scenario.ir1.detected || scenario.ir2.detected || (scenario.ir3 && scenario.ir3.detected))) {
            const activeCompId = scenario.ir1.detected ? "ir1" : (scenario.ir2.detected ? "ir2" : "ir3");
            const activeComp = window.RAILWAY_CONFIG.track.components.find(c => c.id === activeCompId);
            if (activeComp) {
                const tp = polar(cx, cy, r, activeComp.angleDeg);
                const trainGroup = el("g", {
                    transform: `translate(${tp.x.toFixed(1)}, ${tp.y.toFixed(1)}) rotate(${activeComp.angleDeg})`
                });
                trainGroup.appendChild(el("rect", {
                    x: -16, y: -7, width: 32, height: 14, rx: 3,
                    fill: "#35d6d0", stroke: "#060d16", "stroke-width": 1.5
                }));
                trainGroup.appendChild(el("rect", {
                    x: 8, y: -5, width: 5, height: 10, rx: 1, fill: "#060d16"
                }));
                rootG.appendChild(trainGroup);
            }
        }

        // Render configured component nodes
        window.RAILWAY_CONFIG.track.components.forEach(comp => {
            const pos = polar(cx, cy, r * comp.radialOffset, comp.angleDeg);
            const live = getComponentLiveStatus(comp.id, scenario);
            const isSelected = comp.id === selectedId;

            const g = el("g", {
                class: "track-node",
                "data-comp-id": comp.id,
                tabindex: "0",
                role: "button",
                "aria-label": `${comp.name}: ${live.state}`
            });
            g.addEventListener("click", () => onSelect(comp.id));
            g.addEventListener("keydown", (e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(comp.id);
                }
            });

            // Connector tick to track
            const trackPt = polar(cx, cy, r, comp.angleDeg);
            g.appendChild(el("line", {
                x1: pos.x.toFixed(1), y1: pos.y.toFixed(1),
                x2: trackPt.x.toFixed(1), y2: trackPt.y.toFixed(1),
                stroke: "#21354b", "stroke-width": 1
            }));

            // Outer selection ring
            if (isSelected) {
                g.appendChild(el("circle", {
                    cx: pos.x.toFixed(1), cy: pos.y.toFixed(1), r: 17,
                    fill: "none", stroke: "#35d6d0", "stroke-width": 1.5, "stroke-dasharray": "3 2"
                }));
            }

            // Node circle
            g.appendChild(el("circle", {
                class: "node-ring",
                cx: pos.x.toFixed(1), cy: pos.y.toFixed(1), r: 12,
                fill: "#121c25", stroke: live.color, "stroke-width": 2
            }));

            // Short code inside node
            const shortMap = {
                ultrasonic: "US",
                ir1: "IR1",
                ir2: "IR2",
                ir3: "IR3",
                gate: "GT",
                signal: "SIG",
                buzzer: "BZ"
            };
            g.appendChild(el("text", {
                x: pos.x.toFixed(1), y: (pos.y + 3.5).toFixed(1),
                fill: "#cbccd1", "font-size": "8.5", "font-weight": "700",
                "text-anchor": "middle", "font-family": "var(--font-mono)"
            }, shortMap[comp.id] || "?"));

            // External label positioned cleanly outside node circle without overlap
            const rad = ((comp.angleDeg - 90) * Math.PI) / 180;
            const cosA = Math.cos(rad);
            const sinA = Math.sin(rad);
            const isOuter = comp.radialOffset >= 1.0;
            const labelDist = isOuter ? 24 : -24;
            const lx = pos.x + cosA * labelDist;
            const ly = pos.y + sinA * labelDist + (sinA > 0.3 ? 6 : sinA < -0.3 ? -2 : 3);
            let anchor = "middle";
            if (isOuter) {
                if (cosA > 0.28) anchor = "start";
                else if (cosA < -0.28) anchor = "end";
            } else {
                if (cosA > 0.28) anchor = "end";
                else if (cosA < -0.28) anchor = "start";
            }
            g.appendChild(el("text", {
                x: lx.toFixed(1), y: ly.toFixed(1),
                fill: isSelected ? "#35d6d0" : "#b8cae0",
                "font-size": "10.5", "font-weight": isSelected ? "700" : "500",
                "text-anchor": anchor
            }, comp.name.replace(" Sensor", "").replace(" (Servo)", "")));

            rootG.appendChild(g);
        });
    }

    return {
        render,
        getComponentLiveStatus
    };
})();
