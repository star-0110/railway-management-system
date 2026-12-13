/**
 * Railway Monitoring System — Main Application Controller
 * Supports Live Mode (Python Backend WebSocket on port 8765) and Demo Mode.
 */
(() => {
    const MAX_LIVE_POINTS = 40;

    const state = {
        activePage: "overview",
        dataMode: (window.RAILWAY_CONFIG && window.RAILWAY_CONFIG.defaultMode) || "live",
        scenarioId: "normal",
        timeRange: "1h",
        windowOffset: 0,
        refreshSec: 5,
        refreshTimerId: null,
        selectedComponentId: "ultrasonic",
        trackZoom: 1,
        trackShowZones: true,
        logSeverityFilter: "ALL",
        logComponentFilter: "ALL",
        logSearchQuery: "",
        expandedLogId: null,
        explorerComponentFilter: "ALL"
    };

    function createEmptyLiveModel() {
        return {
            wsState: "disconnected",
            wsDetail: "Disconnected",
            lastMsgTimeMs: null,
            msgTimestampsMs: [],
            espOnline: false,
            systemState: "WAITING",
            systemSeverity: "muted",
            telemetryAgeMs: null,
            sampleRateHz: 0,
            samplesSparkline: [],
            ultrasonic: { valid: false, timeout: false, distanceCm: null },
            ir1: { raw: null, detected: null, lastChange: "--" },
            ir2: { raw: null, detected: null, lastChange: "--" },
            ir3: { raw: null, detected: null, lastChange: "--" },
            health: {
                online: null,
                ultrasonic: null,
                ir1: null,
                ir2: null,
                ir3: null,
                lastUpdateMs: null
            },
            gate: { commandedState: "UNKNOWN", servoAngleDeg: null },
            signal: "UNKNOWN",
            buzzerActive: null,
            motor: { available: false, state: "Not instrumented" },
            speed: { available: false, label: "Not measured" },
            positionSummary: "Position unknown",
            timestamps: [],
            distanceSeries: [],
            timeoutIndices: [],
            ir1Series: [],
            ir2Series: [],
            ir3Series: [],
            gateSeries: [],
            events: []
        };
    }

    let liveModel = createEmptyLiveModel();
    let liveEventSeq = 1;

    const els = {};

    function cacheDom() {
        els.navPills = document.querySelectorAll("[data-page]");
        els.drawerNavBtns = document.querySelectorAll("[data-drawer-page]");
        els.pageViews = document.querySelectorAll(".page-view");
        els.dataModeSelect = document.getElementById("data-mode-select");
        els.scenarioSelect = document.getElementById("scenario-select");
        els.timeRangeSelect = document.getElementById("time-range-select");
        els.prevWindowBtn = document.getElementById("prev-window-btn");
        els.nextWindowBtn = document.getElementById("next-window-btn");
        els.refreshSelect = document.getElementById("refresh-select");
        els.manualRefreshBtn = document.getElementById("manual-refresh-btn");
        els.lastSyncText = document.getElementById("last-sync-text");
        els.modeBadge = document.getElementById("mode-badge");
        els.modeBadgeText = document.getElementById("mode-badge-text");
        els.espStatusBadge = document.getElementById("esp-status-badge");
        els.espStatusText = document.getElementById("esp-status-text");
        els.wsStatusBadge = document.getElementById("ws-status-badge");
        els.wsStatusText = document.getElementById("ws-status-text");
        els.popoverModeVal = document.getElementById("popover-mode-val");
        els.popoverWsUrl = document.getElementById("popover-ws-url");
        els.popoverWsState = document.getElementById("popover-ws-state");
        els.wsReconnectBtn = document.getElementById("ws-reconnect-btn");
        els.chipModeVal = document.getElementById("chip-mode-val");
        els.explorerModeBannerText = document.getElementById("explorer-mode-banner-text");

        // Drawer & Popover
        els.menuToggleBtn = document.getElementById("menu-toggle-btn");
        els.sideDrawer = document.getElementById("side-drawer");
        els.drawerBackdrop = document.getElementById("drawer-backdrop");
        els.drawerCloseBtn = document.getElementById("drawer-close-btn");
        els.profileToggleBtn = document.getElementById("profile-toggle-btn");
        els.operatorPopover = document.getElementById("operator-popover");
        els.popoverCloseBtn = document.getElementById("popover-close-btn");
        els.chipFirmwareBtn = document.getElementById("chip-firmware-btn");
        els.chipCycleScenarioBtn = document.getElementById("chip-cycle-scenario-btn");

        // Hero KPIs
        els.kpiEspLink = document.getElementById("kpi-esp-link");
        els.kpiEspSub = document.getElementById("kpi-esp-sub");
        els.kpiSampleRate = document.getElementById("kpi-sample-rate");
        els.kpiSparkline = document.getElementById("kpi-sparkline");
        els.kpiEventCount = document.getElementById("kpi-event-count");
        els.kpiAlertCount = document.getElementById("kpi-alert-count");

        // 6-card Hardware Status strip
        els.hwStateWord = document.getElementById("hw-state-word");
        els.gaugeUltrasonic = document.getElementById("gauge-ultrasonic");
        els.gaugeUltrasonicVal = document.getElementById("gauge-ultrasonic-val");
        els.gaugeGate = document.getElementById("gauge-gate");
        els.gaugeGateVal = document.getElementById("gauge-gate-val");
        els.hwIrReadout = document.getElementById("hw-ir-readout");
        els.hwIrSub = document.getElementById("hw-ir-sub");
        els.hwSignalReadout = document.getElementById("hw-signal-readout");
        els.hwBuzzerSub = document.getElementById("hw-buzzer-sub");
        els.hwSpeedReadout = document.getElementById("hw-speed-readout");
        els.hwMotorSub = document.getElementById("hw-motor-sub");
        els.hwHealthReadout = document.getElementById("hw-health-readout");
        els.hwHealthSub = document.getElementById("hw-health-sub");

        // Overview Charts & Legends
        els.chartTimeline = document.getElementById("chart-timeline");
        els.chartDistance = document.getElementById("chart-distance");
        els.tooltipTimeline = document.getElementById("tooltip-timeline");
        els.tooltipDistance = document.getElementById("tooltip-distance");
        els.distLegendBody = document.getElementById("dist-legend-body");
        els.timelineLegendBody = document.getElementById("timeline-legend-body");
        els.overviewEventsBody = document.getElementById("overview-events-body");

        // Railway Control Center
        els.rccSvg = document.getElementById("rcc-track-svg");
        els.rccPosBadge = document.getElementById("rcc-pos-badge");
        els.rccInspectorKv = document.getElementById("rcc-inspector-kv");
        els.rccComponentList = document.getElementById("rcc-component-list");
        els.rccToggleZonesBtn = document.getElementById("rcc-toggle-zones-btn");
        els.rccZoomOutBtn = document.getElementById("rcc-zoom-out-btn");
        els.rccZoomResetBtn = document.getElementById("rcc-zoom-reset-btn");
        els.rccZoomInBtn = document.getElementById("rcc-zoom-in-btn");

        // Data Explorer
        els.explorerComponentFilter = document.getElementById("explorer-component-filter");
        els.explorerDistanceChart = document.getElementById("explorer-distance-chart");
        els.explorerTimelineChart = document.getElementById("explorer-timeline-chart");
        els.explorerDistCard = document.getElementById("explorer-dist-card");
        els.explorerTimelineCard = document.getElementById("explorer-timeline-card");

        // Logs & Diagnostics
        els.diagTotal = document.getElementById("diag-total");
        els.diagWarnings = document.getElementById("diag-warnings");
        els.diagCritical = document.getElementById("diag-critical");
        els.diagResolved = document.getElementById("diag-resolved");
        els.logSearchInput = document.getElementById("log-search-input");
        els.logSeverityFilter = document.getElementById("log-severity-filter");
        els.logComponentFilter = document.getElementById("log-component-filter");
        els.logResetBtn = document.getElementById("log-reset-btn");
        els.logsTableBody = document.getElementById("logs-table-body");
    }

    function setActivePage(pageId) {
        state.activePage = pageId;
        els.navPills.forEach(btn => {
            btn.classList.toggle("is-active", btn.dataset.page === pageId);
        });
        els.drawerNavBtns.forEach(btn => {
            btn.classList.toggle("is-active", btn.dataset.drawerPage === pageId);
        });
        els.pageViews.forEach(view => {
            view.classList.toggle("is-active", view.id === `page-${pageId}`);
        });
        if (window.location.hash !== `#${pageId}`) {
            try {
                history.replaceState(null, "", `#${pageId}`);
            } catch (_) {
                window.location.hash = pageId;
            }
        }
        renderAll();
    }

    function formatStats(values) {
        const nums = values.filter(v => typeof v === "number");
        if (nums.length === 0) return { mean: "—", max: "—", last: "Invalid" };
        const sum = nums.reduce((a, b) => a + b, 0);
        const mean = (sum / nums.length).toFixed(1);
        const max = Math.max(...nums).toFixed(1);
        const lastRaw = values[values.length - 1];
        const last = typeof lastRaw === "number" ? lastRaw.toFixed(1) : "Invalid";
        return { mean: `${mean} cm`, max: `${max} cm`, last: last === "Invalid" ? "Invalid" : `${last} cm` };
    }

    function severityClass(sev) {
        if (sev === "CRITICAL") return "sev-critical";
        if (sev === "WARNING") return "sev-warning";
        return "sev-info";
    }

    function renderOverview(scenario, timestamps) {
        // Top KPI Row
        if (state.dataMode === "live") {
            if (liveModel.wsState !== "connected") {
                els.kpiEspLink.textContent = "OFFLINE";
                els.kpiEspLink.className = "kpi-value tabular c-critical";
                els.kpiEspSub.textContent = liveModel.wsDetail || "WebSocket disconnected";
            } else if (!liveModel.lastMsgTimeMs) {
                els.kpiEspLink.textContent = "WAITING";
                els.kpiEspLink.className = "kpi-value tabular c-muted";
                els.kpiEspSub.textContent = "Connected — awaiting telemetry";
            } else {
                const ageMs = Date.now() - liveModel.lastMsgTimeMs;
                const isStale = ageMs > window.RAILWAY_CONFIG.thresholds.staleTelemetryMs;
                els.kpiEspLink.textContent = ageMs < 1000 ? `${ageMs} ms` : `${(ageMs / 1000).toFixed(1)} s`;
                els.kpiEspLink.className = `kpi-value tabular ${isStale ? "c-warning" : "c-normal"}`;
                els.kpiEspSub.textContent = isStale ? "Telemetry stale (>5s)" : "Live backend stream";
            }
        } else if (scenario.espOnline) {
            els.kpiEspLink.textContent = `${scenario.telemetryAgeMs} ms`;
            els.kpiEspLink.className = "kpi-value tabular c-normal";
            els.kpiEspSub.textContent = "ESP32 Online (Demo Fixture)";
        } else {
            els.kpiEspLink.textContent = "OFFLINE";
            els.kpiEspLink.className = "kpi-value tabular c-critical";
            els.kpiEspSub.textContent = "Heartbeat / LWT lost";
        }

        els.kpiSampleRate.textContent = scenario.sampleRateHz.toFixed(1);
        window.RAILWAY_CHARTS.renderSparkline(els.kpiSparkline, scenario.samplesSparkline, "#38bdf8");

        els.kpiEventCount.textContent = String(scenario.events.length);
        const activeAlerts = scenario.events.filter(e => (e.severity === "WARNING" || e.severity === "CRITICAL") && e.status === "ACTIVE").length;
        els.kpiAlertCount.textContent = String(activeAlerts);
        els.kpiAlertCount.className = `kpi-value tabular ${activeAlerts > 0 ? "c-warning" : "c-normal"}`;

        // 6-Card Hardware Status Strip
        const stateColorMap = { normal: "c-normal", warning: "c-warning", critical: "c-critical" };
        els.hwStateWord.textContent = scenario.systemState;
        els.hwStateWord.className = `status-word ${stateColorMap[scenario.systemSeverity] || "c-muted"}`;

        // Ultrasonic Arc Gauge
        const us = scenario.ultrasonic;
        window.RAILWAY_CHARTS.renderArcGauge(els.gaugeUltrasonic, {
            value: us.valid ? us.distanceCm : 0,
            min: 0,
            max: window.RAILWAY_CONFIG.thresholds.ultrasonicMaxRangeCm,
            threshold: window.RAILWAY_CONFIG.thresholds.ultrasonicArrivalCm,
            color: us.valid && us.distanceCm < 25 ? "#f4b942" : "#38bdf8",
            invalid: !us.valid
        });
        els.gaugeUltrasonicVal.textContent = us.valid
            ? `${us.distanceCm.toFixed(1)} cm`
            : (us.timeout ? "TIMEOUT" : "N/A");
        els.gaugeUltrasonicVal.className = `gauge-reading tabular ${us.timeout ? "c-warning" : ""}`;

        // Gate Arc Gauge (Commanded)
        const gate = scenario.gate;
        window.RAILWAY_CHARTS.renderArcGauge(els.gaugeGate, {
            value: typeof gate.servoAngleDeg === "number" ? gate.servoAngleDeg : 0,
            min: 0,
            max: 180,
            color: gate.commandedState === "CLOSED" ? "#f4b942" : "#33c481",
            invalid: gate.servoAngleDeg === null
        });
        els.gaugeGateVal.textContent = gate.servoAngleDeg !== null ? `${gate.servoAngleDeg}°` : "UNKNOWN";

        // IR1 / IR2 / IR3 Readout
        if (!scenario.espOnline || scenario.ir1.detected === null) {
            els.hwIrReadout.textContent = "-- / -- / --";
            els.hwIrReadout.className = "readout-main tabular c-muted";
            els.hwIrSub.textContent = scenario.espOnline ? "RAW: -- / -- / --" : "Waiting for sensor data";
        } else {
            const ir1Txt = scenario.ir1.detected ? "DET" : "CLR";
            const ir2Txt = scenario.ir2.detected ? "DET" : "CLR";
            const ir3Det = scenario.ir3 ? scenario.ir3.detected : null;
            const ir3Txt = ir3Det === null ? "--" : (ir3Det ? "DET" : "CLR");
            const anyDet = scenario.ir1.detected || scenario.ir2.detected || ir3Det;
            els.hwIrReadout.textContent = `${ir1Txt} / ${ir2Txt} / ${ir3Txt}`;
            els.hwIrReadout.className = `readout-main tabular ${anyDet ? "c-cyan" : "c-normal"}`;
            const rawStr = [scenario.ir1, scenario.ir2, scenario.ir3]
                .map(s => (!s || s.raw === null) ? "--" : (s.raw === 0 ? "LOW" : "HIGH"))
                .join(" / ");
            els.hwIrSub.textContent = `RAW: ${rawStr}`;
        }

        // Signal & Buzzer
        els.hwSignalReadout.textContent = scenario.signal;
        const sigColor = scenario.signal === "RED"
            ? "c-critical"
            : (scenario.signal === "YELLOW" ? "c-warning" : (scenario.signal === "GREEN" ? "c-normal" : "c-muted"));
        els.hwSignalReadout.className = `readout-main tabular ${sigColor}`;
        els.hwBuzzerSub.textContent = scenario.buzzerActive === null
            ? "Buzzer: Unknown"
            : (scenario.buzzerActive ? "Buzzer: ACTIVE (720 Hz)" : "Buzzer: Inactive");

        // Speed (Honest unmeasured state)
        els.hwSpeedReadout.textContent = scenario.speed.label;
        els.hwSpeedReadout.className = "readout-main c-muted";
        els.hwSpeedReadout.style.fontSize = "15px";
        els.hwMotorSub.textContent = "Requires IR spacing";

        const health = scenario.health;
        if (!health || health.lastUpdateMs == null) {
            els.hwHealthReadout.textContent = "WAITING";
            els.hwHealthReadout.className = "readout-main tabular c-muted";
            els.hwHealthSub.textContent = "Health topic: Pending";
        } else if (health.online === false) {
            els.hwHealthReadout.textContent = "OFFLINE";
            els.hwHealthReadout.className = "readout-main tabular c-critical";
            els.hwHealthSub.textContent = "ESP32 heartbeat lost";
        } else {
            const sensorHealth = [health.ultrasonic, health.ir1, health.ir2, health.ir3];
            if (sensorHealth.some(item => item && item.level === "FAULT")) {
                els.hwHealthReadout.textContent = "FAULT";
                els.hwHealthReadout.className = "readout-main tabular c-critical";
            } else if (sensorHealth.some(item => item && item.level === "SUSPECT")) {
                els.hwHealthReadout.textContent = "SUSPECT";
                els.hwHealthReadout.className = "readout-main tabular c-warning";
            } else {
                els.hwHealthReadout.textContent = "ALL OK";
                els.hwHealthReadout.className = "readout-main tabular c-normal";
            }
            const faultDetails = sensorHealth
                .filter(item => item && item.level !== "OK")
                .map(item => `${item.name}: ${item.level}`)
                .join(" / ");
            els.hwHealthSub.textContent = faultDetails || "US + IR1/IR2/IR3 OK";
        }

        // Bottom 2 Charts
        window.RAILWAY_CHARTS.renderTimelineChart(els.chartTimeline, timestamps, {
            ir1: scenario.ir1Series,
            ir2: scenario.ir2Series,
            ir3: scenario.ir3Series,
            gate: scenario.gateSeries
        });
        window.RAILWAY_CHARTS.renderDistanceChart(
            els.chartDistance,
            timestamps,
            scenario.distanceSeries,
            scenario.timeoutIndices,
            window.RAILWAY_CONFIG.thresholds.ultrasonicArrivalCm
        );

        window.RAILWAY_CHARTS.attachChartHover(els.chartTimeline, els.tooltipTimeline, timestamps, (idx, ts) => {
            const ir1 = scenario.ir1Series[idx];
            const ir2 = scenario.ir2Series[idx];
            const ir3 = (scenario.ir3Series || [])[idx];
            const gt = scenario.gateSeries[idx];
            const fmt = (v, hi, lo) => (v === null || v === undefined) ? "N/A" : (v ? hi : lo);
            return `${ts} | IR1:${fmt(ir1, "DET", "CLR")} IR2:${fmt(ir2, "DET", "CLR")} IR3:${fmt(ir3, "DET", "CLR")} Gate:${fmt(gt, "OPEN", "CLOSED")}`;
        });

        window.RAILWAY_CHARTS.attachChartHover(els.chartDistance, els.tooltipDistance, timestamps, (idx, ts) => {
            const d = scenario.distanceSeries[idx];
            const isTimeout = scenario.timeoutIndices.includes(idx);
            return `${ts} | ${isTimeout ? "TIMEOUT (Invalid)" : (typeof d === "number" ? `${d.toFixed(1)} cm` : "No data")}`;
        });

        const stats = formatStats(scenario.distanceSeries);
        els.distLegendBody.innerHTML = `
            <tr>
                <td><span class="swatch" style="background:#c084fc"></span>Ultrasonic (GPIO 5/18)</td>
                <td>${stats.mean}</td>
                <td>${stats.max}</td>
                <td>${stats.last}</td>
            </tr>
        `;

        const activePct = (arr) => {
            if (!arr || !arr.length) return "—";
            const valid = arr.filter(v => v !== null && v !== undefined);
            if (!valid.length) return "—";
            return `${Math.round((valid.filter(Boolean).length / valid.length) * 100)}%`;
        };
        const irLast = (ir) => (!ir || ir.detected === null) ? "—" : (ir.detected ? "LOW" : "HIGH");
        els.timelineLegendBody.innerHTML = `
            <tr><td><span class="swatch" style="background:#38bdf8"></span>IR1 (GPIO 4)</td><td>${activePct(scenario.ir1Series)}</td><td>${irLast(scenario.ir1)}</td></tr>
            <tr><td><span class="swatch" style="background:#35d6d0"></span>IR2 (GPIO 23)</td><td>${activePct(scenario.ir2Series)}</td><td>${irLast(scenario.ir2)}</td></tr>
            <tr><td><span class="swatch" style="background:#a855f7"></span>IR3 (Backend)</td><td>${activePct(scenario.ir3Series)}</td><td>${irLast(scenario.ir3)}</td></tr>
            <tr><td><span class="swatch" style="background:#33c481"></span>Gate Cmd (GPIO 12)</td><td>${activePct(scenario.gateSeries)}</td><td>${scenario.gate.commandedState}</td></tr>
        `;

        // Recent events preview (clean monospace log lines)
        els.overviewEventsBody.innerHTML = renderLogLines(scenario.events.slice(0, 5));

        // Update collapsible section summary readouts
        const sumHw = document.getElementById("summary-hardware");
        if (sumHw) {
            const usTxt = us.valid ? `${us.distanceCm.toFixed(1)} cm` : (us.timeout ? "TIMEOUT" : "N/A");
            const gtTxt = gate.servoAngleDeg !== null ? `${gate.servoAngleDeg}°` : "UNKNOWN";
            sumHw.textContent = `${scenario.systemState} · ${usTxt} · Gate ${gtTxt}`;
        }
        const sumSd = document.getElementById("summary-sensor-data");
        if (sumSd) {
            sumSd.textContent = `2 charts · ${state.timeRange}`;
        }
        const sumRe = document.getElementById("summary-recent-events");
        if (sumRe) {
            sumRe.textContent = `${scenario.events.length} events`;
        }
    }

    function renderControlCenter(scenario) {
        els.rccPosBadge.textContent = scenario.positionSummary;
        els.rccZoomResetBtn.textContent = `${Math.round(state.trackZoom * 100)}%`;
        els.rccToggleZonesBtn.classList.toggle("is-active", state.trackShowZones);
        els.rccToggleZonesBtn.setAttribute("aria-pressed", String(state.trackShowZones));

        window.RAILWAY_MAP.render(els.rccSvg, scenario, state.selectedComponentId, (compId) => {
            state.selectedComponentId = compId;
            renderControlCenter(scenario);
        }, { zoom: state.trackZoom, showZones: state.trackShowZones });

        const comp = window.RAILWAY_CONFIG.track.components.find(c => c.id === state.selectedComponentId)
            || window.RAILWAY_CONFIG.track.components[0];
        const live = window.RAILWAY_MAP.getComponentLiveStatus(comp.id, scenario);

        els.rccInspectorKv.innerHTML = `
            <div class="kv-key">Component</div><div class="kv-val">${comp.name}</div>
            <div class="kv-key">Type</div><div class="kv-val">${comp.type}</div>
            <div class="kv-key">GPIO</div><div class="kv-val">${comp.gpio}</div>
            <div class="kv-key">Live State</div><div class="kv-val" style="color:${live.color}">${live.state}</div>
            <div class="kv-key">Detail</div><div class="kv-val">${live.detail}</div>
            <div class="kv-key">Track Angle</div><div class="kv-val">${comp.angleDeg}° (configurable)</div>
            <div class="kv-key">Notes</div><div class="kv-val">${comp.note}</div>
        `;

        els.rccComponentList.innerHTML = window.RAILWAY_CONFIG.track.components.map(c => {
            const st = window.RAILWAY_MAP.getComponentLiveStatus(c.id, scenario);
            return `
                <button type="button" class="comp-row-btn ${c.id === comp.id ? "is-selected" : ""}" data-select-comp="${c.id}">
                    <span>${c.name}</span>
                    <span class="tabular" style="color:${st.color};font-size:11px;font-weight:600">${st.state}</span>
                </button>
            `;
        }).join("");

        els.rccComponentList.querySelectorAll("[data-select-comp]").forEach(btn => {
            btn.addEventListener("click", () => {
                state.selectedComponentId = btn.dataset.selectComp;
                renderControlCenter(scenario);
            });
        });
    }

    function renderDataExplorer(scenario, timestamps) {
        const f = state.explorerComponentFilter;
        els.explorerDistCard.style.display = (f === "ALL" || f === "ULTRASONIC") ? "flex" : "none";
        els.explorerTimelineCard.style.display = (f === "ALL" || f === "IR_GATE") ? "flex" : "none";

        window.RAILWAY_CHARTS.renderDistanceChart(
            els.explorerDistanceChart,
            timestamps,
            scenario.distanceSeries,
            scenario.timeoutIndices,
            window.RAILWAY_CONFIG.thresholds.ultrasonicArrivalCm
        );
        window.RAILWAY_CHARTS.renderTimelineChart(
            els.explorerTimelineChart,
            timestamps,
            { ir1: scenario.ir1Series, ir2: scenario.ir2Series, ir3: scenario.ir3Series, gate: scenario.gateSeries }
        );
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
    }

    function renderLogLines(events, expandable = false) {
        if (!events.length) {
            return `<div class="log-line"><span class="log-ts">--:--:--</span><span class="log-tag">[NONE]</span><span class="log-msg">No events match the selected filters.</span></div>`;
        }
        return events.map(ev => {
            const sevCls = ev.severity === "CRITICAL" ? "is-critical" : (ev.severity === "WARNING" ? "is-warning" : "");
            const valPart = ev.value ? `<span class="log-val">${escapeHtml(ev.value)}</span>` : "";
            const isExpanded = expandable && state.expandedLogId === ev.id;
            const detailHtml = isExpanded
                ? `<div class="log-detail-line">ID: ${escapeHtml(ev.id)} | Code: ${escapeHtml(ev.code)} | Status: ${escapeHtml(ev.status)}</div>`
                : "";
            const lineContent = `<span class="log-ts">${escapeHtml(ev.time)}</span><span class="log-tag ${sevCls}">[${escapeHtml(ev.component)}]</span><span class="log-msg">${escapeHtml(ev.message)}${valPart}</span>${detailHtml}`;
            if (!expandable) {
                return `<div class="log-line">${lineContent}</div>`;
            }
            return `<button type="button" class="log-line log-line-btn" data-log-id="${escapeHtml(ev.id)}" aria-expanded="${isExpanded}">${lineContent}</button>`;
        }).join("");
    }

    function formatPlainLog(events) {
        return events.map(ev => {
            const val = ev.value ? ` (${ev.value})` : "";
            return `${ev.time}  [${ev.component.padEnd(10)}]  ${ev.severity}: ${ev.message}${val}`;
        }).join("\n");
    }

    function copyLogToClipboard(btn, events) {
        const text = formatPlainLog(events);
        const orig = btn.textContent;
        const done = () => {
            btn.textContent = "Copied";
            setTimeout(() => { btn.textContent = orig; }, 1400);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done).catch(done);
        } else {
            done();
        }
    }

    function getFilteredLogs(scenario) {
        const q = state.logSearchQuery.trim().toLowerCase();
        return scenario.events.filter(ev => {
            const sevOk = state.logSeverityFilter === "ALL" || ev.severity === state.logSeverityFilter;
            const compOk = state.logComponentFilter === "ALL" || ev.component === state.logComponentFilter;
            const qOk = !q || ev.message.toLowerCase().includes(q) || ev.code.toLowerCase().includes(q) || ev.component.toLowerCase().includes(q);
            return sevOk && compOk && qOk;
        });
    }

    function renderLogs(scenario) {
        const allEvents = scenario.events;
        const warnings = allEvents.filter(e => e.severity === "WARNING" && e.status === "ACTIVE").length;
        const criticals = allEvents.filter(e => e.severity === "CRITICAL" && e.status === "ACTIVE").length;
        const resolved = allEvents.filter(e => e.status === "RESOLVED").length;

        els.diagTotal.textContent = String(allEvents.length);
        els.diagWarnings.textContent = String(warnings);
        els.diagCritical.textContent = String(criticals);
        els.diagResolved.textContent = String(resolved);

        const hasFilter = state.logSeverityFilter !== "ALL" || state.logComponentFilter !== "ALL" || state.logSearchQuery.trim() !== "";
        els.logResetBtn.style.display = hasFilter ? "inline-flex" : "none";

        const filtered = getFilteredLogs(scenario);
        els.logsTableBody.innerHTML = renderLogLines(filtered, true);
        els.logsTableBody.querySelectorAll("[data-log-id]").forEach(btn => {
            btn.addEventListener("click", () => {
                state.expandedLogId = state.expandedLogId === btn.dataset.logId ? null : btn.dataset.logId;
                renderLogs(scenario);
            });
        });
    }

    function setDrawerOpen(open) {
        els.sideDrawer.classList.toggle("is-open", open);
        els.drawerBackdrop.classList.toggle("is-open", open);
        els.menuToggleBtn.classList.toggle("is-active", open);
        els.menuToggleBtn.setAttribute("aria-expanded", String(open));
        els.sideDrawer.setAttribute("aria-hidden", String(!open));
        if (open) setPopoverOpen(false);
    }

    function setPopoverOpen(open) {
        els.operatorPopover.classList.toggle("is-open", open);
        els.profileToggleBtn.classList.toggle("is-active", open);
        els.profileToggleBtn.setAttribute("aria-expanded", String(open));
        if (open) {
            els.sideDrawer.classList.remove("is-open");
            els.drawerBackdrop.classList.remove("is-open");
            els.menuToggleBtn.classList.remove("is-active");
            els.menuToggleBtn.setAttribute("aria-expanded", "false");
            els.sideDrawer.setAttribute("aria-hidden", "true");
        }
    }

    function triggerRefreshAnimation() {
        els.manualRefreshBtn.classList.remove("is-spinning");
        void els.manualRefreshBtn.offsetWidth;
        els.manualRefreshBtn.classList.add("is-spinning");
    }

    function resetRefreshTimer() {
        if (state.refreshTimerId) {
            clearInterval(state.refreshTimerId);
            state.refreshTimerId = null;
        }
        if (state.refreshSec > 0) {
            state.refreshTimerId = setInterval(() => {
                triggerRefreshAnimation();
                renderAll();
            }, state.refreshSec * 1000);
        }
    }

    function pushLiveEvent(severity, component, code, message, value = null, status = "INFORMATIONAL") {
        const nowStr = new Date().toTimeString().slice(0, 8);
        liveModel.events.unshift({
            id: `LIVE-${liveEventSeq++}`,
            time: nowStr,
            severity,
            component,
            code,
            message,
            value,
            status
        });
        if (liveModel.events.length > 100) {
            liveModel.events.length = 100;
        }
    }

    function appendLiveSeriesPoint(tsLabel, distVal, isTimeout, ir1Det, ir2Det, ir3Det, gateOpenVal) {
        liveModel.timestamps.push(tsLabel);
        liveModel.distanceSeries.push(distVal);
        liveModel.ir1Series.push(ir1Det === null ? null : (ir1Det ? 1 : 0));
        liveModel.ir2Series.push(ir2Det === null ? null : (ir2Det ? 1 : 0));
        liveModel.ir3Series.push(ir3Det === null ? null : (ir3Det ? 1 : 0));
        liveModel.gateSeries.push(gateOpenVal);
        if (isTimeout) {
            liveModel.timeoutIndices.push(liveModel.distanceSeries.length - 1);
        }
        if (liveModel.timestamps.length > MAX_LIVE_POINTS) {
            liveModel.timestamps.shift();
            liveModel.distanceSeries.shift();
            liveModel.ir1Series.shift();
            liveModel.ir2Series.shift();
            liveModel.ir3Series.shift();
            liveModel.gateSeries.shift();
            liveModel.timeoutIndices = liveModel.timeoutIndices
                .map(i => i - 1)
                .filter(i => i >= 0);
        }
    }

    function handleWebSocketMessage(topic, data) {
        if (state.dataMode !== "live") return;
        const nowMs = Date.now();
        const nowStr = new Date(nowMs).toTimeString().slice(0, 8);
        liveModel.lastMsgTimeMs = nowMs;
        liveModel.espOnline = true;

        // Track message rate over last 10 seconds
        liveModel.msgTimestampsMs.push(nowMs);
        liveModel.msgTimestampsMs = liveModel.msgTimestampsMs.filter(t => nowMs - t <= 10000);
        const rate = Number((liveModel.msgTimestampsMs.length / 10).toFixed(1));
        liveModel.sampleRateHz = rate;
        liveModel.samplesSparkline.push(rate);
        if (liveModel.samplesSparkline.length > 16) liveModel.samplesSparkline.shift();

        if (topic === "railway/sensors") {
            const dist = data.ultrasonic_distance_cm;
            const isTimeout = dist === 0;
            const valid = typeof dist === "number" && dist > 0 && dist <= window.RAILWAY_CONFIG.thresholds.ultrasonicMaxRangeCm;

            if (isTimeout) {
                if (!liveModel.ultrasonic.timeout) {
                    pushLiveEvent("WARNING", "ULTRASONIC", "ULTRASONIC_TIMEOUT", "Received 0 cm (treated as timeout/invalid, not 0 cm)", "TIMEOUT", "ACTIVE");
                }
                liveModel.ultrasonic = { valid: false, timeout: true, distanceCm: null };
            } else if (valid) {
                liveModel.ultrasonic = { valid: true, timeout: false, distanceCm: dist };
            }

            const updateIr = (key, label, rawVal) => {
                if (rawVal !== 0 && rawVal !== 1) return;
                const detected = rawVal === 0;
                const prev = liveModel[key].detected;
                if (prev !== detected) {
                    liveModel[key] = { raw: rawVal, detected, lastChange: nowStr };
                    if (detected) {
                        liveModel.positionSummary = `Last detected at ${label}`;
                        pushLiveEvent("INFO", label, `${label}_DETECTED`, `Train detected at ${label} (active LOW)`, "LOW");
                    } else if (prev === true) {
                        pushLiveEvent("INFO", label, `${label}_CLEARED`, `${label} cleared (HIGH)`, "HIGH");
                    }
                }
            };

            updateIr("ir1", "IR1", data.ir1);
            updateIr("ir2", "IR2", data.ir2);
            updateIr("ir3", "IR3", data.ir3);

            const gateNum = liveModel.gate.commandedState === "UNKNOWN"
                ? null
                : (liveModel.gate.commandedState === "OPEN" ? 1 : 0);
            appendLiveSeriesPoint(
                nowStr.slice(0, 5),
                valid ? dist : null,
                isTimeout,
                liveModel.ir1.detected,
                liveModel.ir2.detected,
                liveModel.ir3.detected,
                gateNum
            );

            // Derive system state honestly
            if (isTimeout) {
                liveModel.systemState = "WARNING";
                liveModel.systemSeverity = "warning";
            } else if (valid && dist < window.RAILWAY_CONFIG.thresholds.ultrasonicArrivalCm) {
                liveModel.systemState = "ARRIVAL";
                liveModel.systemSeverity = "warning";
            } else {
                liveModel.systemState = "NORMAL";
                liveModel.systemSeverity = "normal";
            }
        } else if (topic === "railway/events") {
            const evName = String(data.event || "UNKNOWN_EVENT");
            pushLiveEvent("INFO", "ESP32", evName, `Backend event: ${evName}`, evName);
            if (evName === "TRAIN_ARRIVED") {
                liveModel.systemState = "ARRIVAL";
                liveModel.systemSeverity = "warning";
            } else if (evName === "TRAIN_LEFT") {
                liveModel.systemState = "NORMAL";
                liveModel.systemSeverity = "normal";
            }
        } else if (topic === "railway/status") {
            const gateStr = data.gate === "OPEN" || data.gate === "CLOSED" ? data.gate : "UNKNOWN";
            if (liveModel.gate.commandedState !== gateStr && gateStr !== "UNKNOWN") {
                pushLiveEvent("INFO", "GATE", `GATE_${gateStr}`, `Gate commanded ${gateStr}`, gateStr === "OPEN" ? "180°" : "0°");
            }
            liveModel.gate = {
                commandedState: gateStr,
                servoAngleDeg: gateStr === "OPEN" ? 180 : (gateStr === "CLOSED" ? 0 : null)
            };

            if (["RED", "YELLOW", "GREEN"].includes(data.signal)) {
                if (liveModel.signal !== data.signal) {
                    pushLiveEvent("INFO", "SIGNAL", "SIGNAL_CHANGED", `Signal set to ${data.signal}`, data.signal);
                }
                liveModel.signal = data.signal;
            }

            if (typeof data.buzzer === "boolean") {
                if (liveModel.buzzerActive !== data.buzzer) {
                    pushLiveEvent("INFO", "BUZZER", data.buzzer ? "BUZZER_ON" : "BUZZER_OFF", data.buzzer ? "Warning buzzer activated" : "Warning buzzer deactivated", data.buzzer ? "ON" : "OFF");
                }
                liveModel.buzzerActive = data.buzzer;
            }
        } else if (topic === "railway/health") {
            if (typeof data.online === "boolean") {
                liveModel.health.online = data.online;
                liveModel.espOnline = data.online;
                if (!data.online) {
                    liveModel.systemState = "OFFLINE";
                    liveModel.systemSeverity = "critical";
                    pushLiveEvent("CRITICAL", "ESP32", "ESP32_OFFLINE", "ESP32 health heartbeat reports offline", "OFFLINE", "ACTIVE");
                }
            }

            for (const sensorName of ["ultrasonic", "ir1", "ir2", "ir3"]) {
                const sensorHealth = data[sensorName];
                if (!sensorHealth || !["OK", "SUSPECT", "FAULT"].includes(sensorHealth.level)) continue;
                const previous = liveModel.health[sensorName];
                const next = {
                    name: sensorName === "ultrasonic" ? "US" : sensorName.toUpperCase(),
                    level: sensorHealth.level,
                    reason: String(sensorHealth.reason || "NONE")
                };
                liveModel.health[sensorName] = next;
                if (!previous || previous.level !== next.level || previous.reason !== next.reason) {
                    const severity = next.level === "FAULT" ? "CRITICAL" : (next.level === "SUSPECT" ? "WARNING" : "INFO");
                    pushLiveEvent(
                        severity,
                        next.name === "US" ? "ULTRASONIC" : next.name,
                        `HEALTH_${next.level}`,
                        `Sensor health: ${next.level} (${next.reason})`,
                        next.reason,
                        next.level === "OK" ? "RESOLVED" : "ACTIVE"
                    );
                }
            }
            liveModel.health.lastUpdateMs = nowMs;
        }

        renderAll();
    }

    function getActiveModel() {
        if (state.dataMode === "live") {
            return liveModel;
        }
        return window.DEMO_FIXTURES.getScenario(state.scenarioId);
    }

    function setDataMode(mode) {
        state.dataMode = mode === "demo" ? "demo" : "live";
        els.dataModeSelect.value = state.dataMode;
        if (state.dataMode === "live") {
            els.scenarioSelect.style.display = "none";
            liveModel = createEmptyLiveModel();
            window.RAILWAY_WS.connect(window.RAILWAY_CONFIG.websocket.url);
        } else {
            els.scenarioSelect.style.display = "inline-block";
            window.RAILWAY_WS.disconnect();
        }
        renderAll();
    }

    function renderAll() {
        const scenario = getActiveModel();
        const timestamps = state.dataMode === "live"
            ? liveModel.timestamps
            : window.DEMO_FIXTURES.getTimestamps(state.timeRange, state.windowOffset);

        const isLive = state.dataMode === "live";
        els.prevWindowBtn.disabled = isLive;
        els.nextWindowBtn.disabled = isLive || state.windowOffset <= 0;
        const offsetNote = (!isLive && state.windowOffset > 0) ? ` | Window -${state.windowOffset}` : "";

        // Mode & WebSocket badges
        els.modeBadge.className = `status-badge ${isLive ? "is-online" : "is-demo"}`;
        els.modeBadgeText.textContent = isLive ? "LIVE MODE" : "DEMO DATA";
        els.chipModeVal.textContent = isLive ? "LIVE (WS :8765)" : "DEMO DATA (Cycle)";
        els.chipModeVal.style.color = isLive ? "var(--status-normal)" : "var(--status-warning)";
        els.popoverModeVal.textContent = isLive ? "LIVE (WebSocket)" : "DEMO DATA";
        els.popoverModeVal.className = `kv-val ${isLive ? "c-normal" : "c-warning"}`;
        els.popoverWsUrl.textContent = window.RAILWAY_CONFIG.websocket.url;
        els.popoverWsState.textContent = isLive ? `${liveModel.wsState} (${liveModel.wsDetail})` : "Paused (Demo Mode)";

        if (isLive) {
            const wsCls = liveModel.wsState === "connected" ? "is-online" : (liveModel.wsState === "connecting" ? "is-demo" : "is-offline");
            els.wsStatusBadge.className = `status-badge topbar-mqtt-badge ${wsCls}`;
            els.wsStatusText.textContent = liveModel.wsState === "connected" ? "WS: Connected" : (liveModel.wsState === "connecting" ? "WS: Connecting..." : "WS: Disconnected");

            const ageMs = liveModel.lastMsgTimeMs ? (Date.now() - liveModel.lastMsgTimeMs) : null;
            const isStale = ageMs !== null && ageMs > window.RAILWAY_CONFIG.thresholds.staleTelemetryMs;
            if (!liveModel.lastMsgTimeMs) {
                els.espStatusBadge.className = "status-badge is-offline";
                els.espStatusText.textContent = "Telemetry: Waiting";
            } else if (isStale) {
                els.espStatusBadge.className = "status-badge is-demo";
                els.espStatusText.textContent = "Telemetry: Stale";
            } else {
                els.espStatusBadge.className = "status-badge is-online";
                els.espStatusText.textContent = "Telemetry: Live";
            }
            els.lastSyncText.textContent = liveModel.lastMsgTimeMs
                ? `Last live packet: ${new Date(liveModel.lastMsgTimeMs).toLocaleTimeString()}`
                : `Waiting for WebSocket (${window.RAILWAY_CONFIG.websocket.url})`;
            if (els.explorerModeBannerText) {
                els.explorerModeBannerText.innerHTML = `<strong>LIVE MODE:</strong> Displaying telemetry received from <code>${window.RAILWAY_CONFIG.websocket.url}</code>. History builds while connected.`;
            }
        } else {
            els.wsStatusBadge.className = "status-badge topbar-mqtt-badge";
            els.wsStatusText.textContent = "WS: Paused (Demo)";
            els.espStatusBadge.className = `status-badge ${scenario.espOnline ? "is-online" : "is-offline"}`;
            els.espStatusText.textContent = scenario.espOnline ? "ESP32: Demo Online" : "ESP32: Demo Offline";
            els.lastSyncText.textContent = `Last fixture sync: ${new Date().toLocaleTimeString()} (DEMO DATA${offsetNote})`;
            if (els.explorerModeBannerText) {
                els.explorerModeBannerText.innerHTML = `<strong>DEMO DATA:</strong> Charts below display deterministic scenario fixtures, not live hardware readings.`;
            }
        }

        renderOverview(scenario, timestamps);
        renderControlCenter(scenario);
        renderDataExplorer(scenario, timestamps);
        renderLogs(scenario);
    }

    function bindEvents() {
        els.navPills.forEach(btn => {
            btn.addEventListener("click", () => setActivePage(btn.dataset.page));
        });

        els.drawerNavBtns.forEach(btn => {
            btn.addEventListener("click", () => {
                setActivePage(btn.dataset.drawerPage);
                setDrawerOpen(false);
            });
        });

        document.querySelectorAll("[data-goto-page]").forEach(link => {
            link.addEventListener("click", (e) => {
                e.preventDefault();
                setActivePage(link.dataset.gotoPage);
            });
        });

        document.querySelectorAll(".section-toggle").forEach(btn => {
            const block = btn.closest(".section-block");
            const secId = block ? block.dataset.sectionId : null;
            let savedState = null;
            try {
                savedState = secId ? localStorage.getItem(`rail_sec_${secId}`) : null;
            } catch (_) {}
            if (savedState === "collapsed") {
                block.classList.add("is-collapsed");
                btn.setAttribute("aria-expanded", "false");
            } else {
                btn.setAttribute("aria-expanded", "true");
            }
            btn.addEventListener("click", () => {
                const collapsed = block.classList.toggle("is-collapsed");
                btn.setAttribute("aria-expanded", String(!collapsed));
                if (secId) {
                    try {
                        localStorage.setItem(`rail_sec_${secId}`, collapsed ? "collapsed" : "open");
                    } catch (_) {}
                }
            });
        });

        document.querySelectorAll("[data-inspect-comp]").forEach(card => {
            card.addEventListener("click", () => {
                state.selectedComponentId = card.dataset.inspectComp;
                setActivePage("control-center");
            });
        });

        // Topbar Drawer & Operator Popover
        els.menuToggleBtn.addEventListener("click", () => setDrawerOpen(!els.sideDrawer.classList.contains("is-open")));
        els.drawerCloseBtn.addEventListener("click", () => setDrawerOpen(false));
        els.drawerBackdrop.addEventListener("click", () => setDrawerOpen(false));

        els.profileToggleBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            setPopoverOpen(!els.operatorPopover.classList.contains("is-open"));
        });
        els.popoverCloseBtn.addEventListener("click", () => setPopoverOpen(false));
        document.addEventListener("click", (e) => {
            if (els.operatorPopover.classList.contains("is-open") && !els.operatorPopover.contains(e.target) && e.target !== els.profileToggleBtn) {
                setPopoverOpen(false);
            }
        });

        // Context Chips
        els.chipFirmwareBtn.addEventListener("click", () => setDrawerOpen(true));
        els.chipCycleScenarioBtn.addEventListener("click", () => {
            if (state.dataMode === "live") {
                setDataMode("demo");
                return;
            }
            const list = window.DEMO_FIXTURES.getScenarioList();
            const idx = list.findIndex(s => s.id === state.scenarioId);
            const next = list[(idx + 1) % list.length];
            state.scenarioId = next.id;
            els.scenarioSelect.value = next.id;
            renderAll();
        });

        els.dataModeSelect.addEventListener("change", (e) => {
            setDataMode(e.target.value);
        });

        if (els.wsReconnectBtn) {
            els.wsReconnectBtn.addEventListener("click", () => {
                if (state.dataMode !== "live") {
                    setDataMode("live");
                } else {
                    window.RAILWAY_WS.disconnect();
                    window.RAILWAY_WS.connect(window.RAILWAY_CONFIG.websocket.url);
                }
            });
        }

        // Scenario, Time Window Stepping & Auto-Refresh
        els.scenarioSelect.addEventListener("change", (e) => {
            state.scenarioId = e.target.value;
            renderAll();
        });

        els.timeRangeSelect.addEventListener("change", (e) => {
            state.timeRange = e.target.value;
            state.windowOffset = 0;
            renderAll();
        });

        els.prevWindowBtn.addEventListener("click", () => {
            state.windowOffset += 1;
            renderAll();
        });

        els.nextWindowBtn.addEventListener("click", () => {
            if (state.windowOffset > 0) {
                state.windowOffset -= 1;
                renderAll();
            }
        });

        els.manualRefreshBtn.addEventListener("click", () => {
            triggerRefreshAnimation();
            renderAll();
        });

        els.refreshSelect.addEventListener("change", (e) => {
            state.refreshSec = Number(e.target.value) || 0;
            resetRefreshTimer();
        });

        // Railway Control Center Zoom & Zones
        els.rccToggleZonesBtn.addEventListener("click", () => {
            state.trackShowZones = !state.trackShowZones;
            renderAll();
        });
        els.rccZoomInBtn.addEventListener("click", () => {
            state.trackZoom = Math.min(1.6, Number((state.trackZoom + 0.2).toFixed(1)));
            renderAll();
        });
        els.rccZoomOutBtn.addEventListener("click", () => {
            state.trackZoom = Math.max(0.8, Number((state.trackZoom - 0.2).toFixed(1)));
            renderAll();
        });
        els.rccZoomResetBtn.addEventListener("click", () => {
            state.trackZoom = 1;
            renderAll();
        });

        els.explorerComponentFilter.addEventListener("change", (e) => {
            state.explorerComponentFilter = e.target.value;
            renderAll();
        });

        els.logSearchInput.addEventListener("input", (e) => {
            state.logSearchQuery = e.target.value;
            renderAll();
        });

        els.logSeverityFilter.addEventListener("change", (e) => {
            state.logSeverityFilter = e.target.value;
            renderAll();
        });

        els.logComponentFilter.addEventListener("change", (e) => {
            state.logComponentFilter = e.target.value;
            renderAll();
        });

        els.logResetBtn.addEventListener("click", () => {
            state.logSeverityFilter = "ALL";
            state.logComponentFilter = "ALL";
            state.logSearchQuery = "";
            state.expandedLogId = null;
            els.logSeverityFilter.value = "ALL";
            els.logComponentFilter.value = "ALL";
            els.logSearchInput.value = "";
            renderAll();
        });

        const copyOverviewBtn = document.getElementById("copy-overview-log-btn");
        if (copyOverviewBtn) {
            copyOverviewBtn.addEventListener("click", () => {
                const scenario = getActiveModel();
                copyLogToClipboard(copyOverviewBtn, scenario.events.slice(0, 5));
            });
        }

        const copyFullBtn = document.getElementById("copy-full-log-btn");
        if (copyFullBtn) {
            copyFullBtn.addEventListener("click", () => {
                const scenario = getActiveModel();
                copyLogToClipboard(copyFullBtn, getFilteredLogs(scenario));
            });
        }

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
                setDrawerOpen(false);
                setPopoverOpen(false);
            }
        });
    }

    function renderAmbientWaveMesh() {
        const svg = document.querySelector(".ambient-bg svg");
        if (!svg) return;
        const SVG_NS = "http://www.w3.org/2000/svg";
        svg.innerHTML = "";

        const defs = document.createElementNS(SVG_NS, "defs");
        const grad = document.createElementNS(SVG_NS, "linearGradient");
        grad.setAttribute("id", "tealWaveGrad");
        grad.setAttribute("x1", "0%");
        grad.setAttribute("y1", "0%");
        grad.setAttribute("x2", "100%");
        grad.setAttribute("y2", "100%");
        [
            ["0%", "#38bdf8", "0.22"],
            ["48%", "#35d6d0", "0.34"],
            ["100%", "#0ea5e9", "0.14"]
        ].forEach(([offset, color, op]) => {
            const stop = document.createElementNS(SVG_NS, "stop");
            stop.setAttribute("offset", offset);
            stop.setAttribute("stop-color", color);
            stop.setAttribute("stop-opacity", op);
            grad.appendChild(stop);
        });
        defs.appendChild(grad);
        svg.appendChild(defs);

        // 24-strand flowing ribbon wave sweeping top-left -> bottom-center -> mid-right
        const strands = 24;
        for (let i = 0; i < strands; i++) {
            const t = i / (strands - 1);
            const dy = (t - 0.5) * 140;
            const dx = (t - 0.5) * 90;
            const path = document.createElementNS(SVG_NS, "path");
            const d = `M ${-40 + dx * 0.4},${90 + dy * 0.6} C ${340 + dx},${170 - dy * 0.5} ${380 - dx * 0.6},${720 + dy * 0.7} ${760 + dx * 0.5},${690 - dy * 0.4} S ${1160 - dx * 0.3},${250 + dy * 0.8} ${1500},${340 - dy * 0.5}`;
            path.setAttribute("d", d);
            path.setAttribute("fill", "none");
            path.setAttribute("stroke", "url(#tealWaveGrad)");
            path.setAttribute("stroke-width", (0.55 + Math.sin(t * Math.PI) * 0.5).toFixed(2));
            path.setAttribute("stroke-opacity", (0.25 + Math.sin(t * Math.PI) * 0.55).toFixed(2));
            svg.appendChild(path);
        }

        // Subtle telemetry dot-matrix clusters in upper-right & lower-left
        const dotClusters = [
            { x0: 980, y0: 70, cols: 14, rows: 9, step: 22 },
            { x0: 560, y0: 470, cols: 10, rows: 6, step: 20 },
            { x0: 28, y0: 660, cols: 4, rows: 6, step: 18 }
        ];
        dotClusters.forEach((c, ci) => {
            for (let r = 0; r < c.rows; r++) {
                for (let col = 0; col < c.cols; col++) {
                    if ((r * 7 + col * 13 + ci) % 3 === 0) continue;
                    const dot = document.createElementNS(SVG_NS, "circle");
                    const isBright = (r * 5 + col * 11 + ci) % 17 === 0;
                    dot.setAttribute("cx", String(c.x0 + col * c.step));
                    dot.setAttribute("cy", String(c.y0 + r * c.step));
                    dot.setAttribute("r", isBright ? "2.1" : "1.1");
                    dot.setAttribute("fill", isBright ? "#67e8f9" : "#38bdf8");
                    dot.setAttribute("fill-opacity", isBright ? "0.65" : "0.18");
                    svg.appendChild(dot);
                }
            }
        });
    }

    function init() {
        cacheDom();
        renderAmbientWaveMesh();
        // Populate scenario selector
        els.scenarioSelect.innerHTML = window.DEMO_FIXTURES.getScenarioList()
            .map(s => `<option value="${s.id}">${s.label}</option>`)
            .join("");
        els.scenarioSelect.value = state.scenarioId;

        window.RAILWAY_WS.onStatus((wsState, detail) => {
            liveModel.wsState = wsState;
            liveModel.wsDetail = detail || wsState;
            if (state.dataMode === "live") {
                renderAll();
            }
        });
        window.RAILWAY_WS.onMessage(handleWebSocketMessage);
        window.RAILWAY_WS.onError((code, msg) => {
            if (state.dataMode === "live") {
                pushLiveEvent("WARNING", "TELEMETRY", code, msg, null, "ACTIVE");
                renderAll();
            }
        });

        bindEvents();
        const initialHash = window.location.hash.replace("#", "");
        const validPages = ["overview", "control-center", "data-explorer", "logs"];
        if (validPages.includes(initialHash)) {
            setActivePage(initialHash);
        }
        setDataMode(state.dataMode);
        resetRefreshTimer();
    }

    document.addEventListener("DOMContentLoaded", init);
})();
