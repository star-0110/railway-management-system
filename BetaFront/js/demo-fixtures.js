/**
 * Deterministic Demo Fixtures for Phase 1 UI Prototype
 * All values are explicitly labelled DEMO DATA and model the exact
 * hardware & logic in railwaySystem.ino and ANTIGRAVITY.md.
 */
window.DEMO_FIXTURES = (() => {
    const BASE_TIME = new Date("2026-12-01T19:00:00Z").getTime();

    function makeTimestamps(count, stepSec, offsetSteps = 0) {
        const out = [];
        const offsetMs = offsetSteps * count * stepSec * 1000;
        for (let i = count - 1; i >= 0; i--) {
            const t = new Date(BASE_TIME - offsetMs - i * stepSec * 1000);
            out.push(t.toISOString().slice(11, 16));
        }
        return out;
    }

    const scenarios = {
        normal: {
            id: "normal",
            label: "Normal / Clear Track",
            espOnline: true,
            mqttConnected: false, // Phase 1 demo mode
            systemState: "NORMAL",
            systemSeverity: "normal",
            telemetryAgeMs: 150,
            sampleRateHz: 6.7,
            samplesSparkline: [6.4, 6.6, 6.7, 6.5, 6.7, 6.8, 6.6, 6.7, 6.7, 6.6, 6.7, 6.7],
            ultrasonic: { valid: true, timeout: false, distanceCm: 74.2 },
            ir1: { raw: 1, detected: false, lastChange: "18:54:12" },
            ir2: { raw: 1, detected: false, lastChange: "18:54:28" },
            ir3: { raw: 1, detected: false, lastChange: "18:54:40" },
            gate: { commandedState: "OPEN", servoAngleDeg: 180 },
            signal: "GREEN",
            buzzerActive: false,
            motor: { available: false, state: "Not instrumented" },
            speed: { available: false, label: "Not measured" },
            positionSummary: "Position unknown",
            distanceSeries: [78.0, 76.5, 75.1, 74.8, 76.2, 75.0, 73.9, 74.5, 75.4, 74.1, 73.8, 74.2],
            timeoutIndices: [],
            ir1Series: [0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
            ir2Series: [0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0],
            ir3Series: [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0],
            gateSeries: [1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1],
            events: [
                { id: "EVT-104", time: "18:54:28", severity: "INFO", component: "IR2", code: "TRAIN_PASSAGE_SEQUENCE_COMPLETED", message: "IR2 cleared; gate commanded OPEN (180 deg), signal GREEN", value: "180°", status: "INFORMATIONAL" },
                { id: "EVT-103", time: "18:54:24", severity: "INFO", component: "IR2", code: "IR2_DETECTED", message: "Train detected at IR Sensor 2 (active LOW)", value: "LOW", status: "INFORMATIONAL" },
                { id: "EVT-102", time: "18:54:12", severity: "INFO", component: "IR1", code: "IR1_DETECTED", message: "Train arrived at IR1; gate commanded CLOSED (0 deg), buzzer 720 Hz", value: "LOW", status: "INFORMATIONAL" },
                { id: "EVT-101", time: "18:54:09", severity: "INFO", component: "ULTRASONIC", code: "ARRIVAL_ARMED", message: "Distance below 25 cm arming threshold", value: "19.4 cm", status: "INFORMATIONAL" },
                { id: "EVT-100", time: "18:45:00", severity: "INFO", component: "ESP32", code: "DEMO_SESSION_STARTED", message: "Deterministic demo fixture loaded (no live MQTT broker)", value: null, status: "INFORMATIONAL" }
            ]
        },

        arrival: {
            id: "arrival",
            label: "Train Arrival Sequence",
            espOnline: true,
            mqttConnected: false,
            systemState: "ARRIVAL",
            systemSeverity: "warning",
            telemetryAgeMs: 150,
            sampleRateHz: 6.7,
            samplesSparkline: [6.5, 6.7, 6.7, 6.6, 6.8, 6.7, 6.7, 6.7, 6.6, 6.7, 6.7, 6.7],
            ultrasonic: { valid: true, timeout: false, distanceCm: 16.8 },
            ir1: { raw: 0, detected: true, lastChange: "18:59:54" },
            ir2: { raw: 1, detected: false, lastChange: "18:54:28" },
            ir3: { raw: 1, detected: false, lastChange: "18:54:40" },
            gate: { commandedState: "CLOSED", servoAngleDeg: 0 },
            signal: "RED",
            buzzerActive: true,
            motor: { available: false, state: "Not instrumented" },
            speed: { available: false, label: "Not measured" },
            positionSummary: "Last detected at IR1",
            distanceSeries: [82.0, 74.5, 63.2, 51.0, 40.4, 31.8, 24.5, 21.0, 19.2, 18.0, 17.1, 16.8],
            timeoutIndices: [],
            ir1Series: [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1],
            ir2Series: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
            ir3Series: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
            gateSeries: [1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0],
            events: [
                { id: "EVT-205", time: "18:59:54", severity: "INFO", component: "BUZZER", code: "BUZZER_ACTIVATED", message: "Warning buzzer pulsing 720 Hz (350 ms ON / 100 ms OFF)", value: "720 Hz", status: "ACTIVE" },
                { id: "EVT-204", time: "18:59:54", severity: "INFO", component: "GATE", code: "GATE_CLOSE_COMMAND_ISSUED", message: "Servo commanded to 0 deg (CLOSED); physical position unverified", value: "0°", status: "ACTIVE" },
                { id: "EVT-203", time: "18:59:54", severity: "INFO", component: "SIGNAL", code: "SIGNAL_CHANGED", message: "Signal LEDs set to RED ON / GREEN OFF", value: "RED", status: "ACTIVE" },
                { id: "EVT-202", time: "18:59:54", severity: "INFO", component: "IR1", code: "IR1_DETECTED", message: "Train detected at IR Sensor 1 while arrival armed (t = 1)", value: "LOW", status: "ACTIVE" },
                { id: "EVT-201", time: "18:59:51", severity: "INFO", component: "ULTRASONIC", code: "ARRIVAL_ARMED", message: "Valid ultrasonic reading below 25 cm threshold", value: "21.0 cm", status: "INFORMATIONAL" }
            ]
        },

        departure: {
            id: "departure",
            label: "Train Departure Sequence",
            espOnline: true,
            mqttConnected: false,
            systemState: "NORMAL",
            systemSeverity: "normal",
            telemetryAgeMs: 150,
            sampleRateHz: 6.7,
            samplesSparkline: [6.7, 6.6, 6.7, 6.7, 6.5, 6.7, 6.8, 6.7, 6.6, 6.7, 6.7, 6.7],
            ultrasonic: { valid: true, timeout: false, distanceCm: 58.6 },
            ir1: { raw: 1, detected: false, lastChange: "18:59:58" },
            ir2: { raw: 0, detected: true, lastChange: "19:00:00" },
            ir3: { raw: 1, detected: false, lastChange: "18:54:40" },
            gate: { commandedState: "OPEN", servoAngleDeg: 180 },
            signal: "GREEN",
            buzzerActive: false,
            motor: { available: false, state: "Not instrumented" },
            speed: { available: false, label: "Not measured" },
            positionSummary: "Last detected at IR2",
            distanceSeries: [16.8, 18.2, 22.4, 29.0, 35.1, 41.0, 45.8, 49.2, 52.4, 55.1, 57.0, 58.6],
            timeoutIndices: [],
            ir1Series: [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
            ir2Series: [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1],
            ir3Series: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
            gateSeries: [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1],
            events: [
                { id: "EVT-304", time: "19:00:00", severity: "INFO", component: "GATE", code: "GATE_OPEN_COMMAND_ISSUED", message: "Servo commanded to 180 deg (OPEN); buzzer deactivated", value: "180°", status: "RESOLVED" },
                { id: "EVT-303", time: "19:00:00", severity: "INFO", component: "SIGNAL", code: "SIGNAL_CHANGED", message: "Signal LEDs set to GREEN ON / RED OFF", value: "GREEN", status: "INFORMATIONAL" },
                { id: "EVT-302", time: "19:00:00", severity: "INFO", component: "IR2", code: "IR2_DETECTED", message: "Departure trigger at IR Sensor 2 (IR1=HIGH, IR2=LOW)", value: "LOW", status: "INFORMATIONAL" },
                { id: "EVT-301", time: "18:59:58", severity: "INFO", component: "IR1", code: "IR1_CLEARED", message: "IR Sensor 1 returned to HIGH (Clear)", value: "HIGH", status: "INFORMATIONAL" }
            ]
        },

        timeout: {
            id: "timeout",
            label: "Ultrasonic Timeout (Invalid)",
            espOnline: true,
            mqttConnected: false,
            systemState: "WARNING",
            systemSeverity: "warning",
            telemetryAgeMs: 150,
            sampleRateHz: 6.7,
            samplesSparkline: [6.7, 6.5, 6.6, 6.4, 6.2, 6.5, 6.7, 6.6, 6.4, 6.5, 6.6, 6.5],
            ultrasonic: { valid: false, timeout: true, distanceCm: null },
            ir1: { raw: 1, detected: false, lastChange: "18:54:12" },
            ir2: { raw: 1, detected: false, lastChange: "18:54:28" },
            ir3: { raw: 1, detected: false, lastChange: "18:54:40" },
            gate: { commandedState: "OPEN", servoAngleDeg: 180 },
            signal: "GREEN",
            buzzerActive: false,
            motor: { available: false, state: "Not instrumented" },
            speed: { available: false, label: "Not measured" },
            positionSummary: "Position unknown",
            distanceSeries: [72.1, 71.8, 72.4, 71.9, null, null, 72.0, 71.5, null, null, null, null],
            timeoutIndices: [4, 5, 8, 9, 10, 11],
            ir1Series: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
            ir2Series: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
            ir3Series: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
            gateSeries: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            events: [
                { id: "EVT-403", time: "18:59:59", severity: "WARNING", component: "ULTRASONIC", code: "ULTRASONIC_TIMEOUT", message: "pulseIn() returned 0 (25,000 us timeout). Treated as invalid reading, NOT 0 cm.", value: "TIMEOUT", status: "ACTIVE" },
                { id: "EVT-402", time: "18:58:10", severity: "INFO", component: "ULTRASONIC", code: "ULTRASONIC_RECOVERED", message: "Valid echo pulse restored briefly", value: "71.5 cm", status: "RESOLVED" },
                { id: "EVT-401", time: "18:57:40", severity: "WARNING", component: "ULTRASONIC", code: "ULTRASONIC_TIMEOUT", message: "Echo pulse timeout on GPIO 18; suspected alignment or wiring noise", value: "TIMEOUT", status: "RESOLVED" }
            ]
        },

        offline: {
            id: "offline",
            label: "ESP32 Offline (LWT)",
            espOnline: false,
            mqttConnected: false,
            systemState: "OFFLINE",
            systemSeverity: "critical",
            telemetryAgeMs: null,
            sampleRateHz: 0.0,
            samplesSparkline: [6.7, 6.7, 6.6, 6.7, 6.5, 0, 0, 0, 0, 0, 0, 0],
            ultrasonic: { valid: false, timeout: false, distanceCm: null },
            ir1: { raw: null, detected: null, lastChange: "18:51:04" },
            ir2: { raw: null, detected: null, lastChange: "18:51:20" },
            ir3: { raw: null, detected: null, lastChange: "18:51:30" },
            gate: { commandedState: "UNKNOWN", servoAngleDeg: null },
            signal: "UNKNOWN",
            buzzerActive: null,
            motor: { available: false, state: "Not instrumented" },
            speed: { available: false, label: "Not measured" },
            positionSummary: "Position unknown",
            distanceSeries: [69.0, 69.4, 68.8, 69.1, 69.0, null, null, null, null, null, null, null],
            timeoutIndices: [],
            ir1Series: [0, 0, 0, 0, 0, null, null, null, null, null, null, null],
            ir2Series: [0, 0, 0, 0, 0, null, null, null, null, null, null, null],
            ir3Series: [0, 0, 0, 0, 0, null, null, null, null, null, null, null],
            gateSeries: [1, 1, 1, 1, 1, null, null, null, null, null, null, null],
            events: [
                { id: "EVT-502", time: "18:55:02", severity: "CRITICAL", component: "ESP32", code: "ESP32_OFFLINE", message: "ESP32 heartbeat lost / LWT offline. Communication loss (not confirmed track fault).", value: "OFFLINE", status: "ACTIVE" },
                { id: "EVT-501", time: "18:54:57", severity: "WARNING", component: "TELEMETRY", code: "STALE_TELEMETRY", message: "No telemetry packet received within 5000 ms threshold", value: ">5000 ms", status: "ACTIVE" }
            ]
        }
    };

    return {
        getScenario(id) {
            return scenarios[id] || scenarios.normal;
        },
        getScenarioList() {
            return Object.values(scenarios).map(s => ({ id: s.id, label: s.label }));
        },
        getTimestamps(rangeKey, offsetSteps = 0) {
            const stepMap = { "5m": 25, "1h": 300, "24h": 7200 };
            return makeTimestamps(12, stepMap[rangeKey] || 300, offsetSteps);
        }
    };
})();
