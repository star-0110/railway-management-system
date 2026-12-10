/**
 * Railway Monitoring System — Local Configuration
 *
 * Geometry, sensor positions, and thresholds are configurable here
 * until physical measurements of the miniature railway are confirmed.
 * Do NOT store private MQTT credentials in committed frontend source.
 */
window.RAILWAY_CONFIG = {
    systemId: "miniature-loop-01",
    gatewayId: "esp32-node-01",
    firmwareRef: "railwaySystem.ino (read-only)",

    // Data mode: "demo" | "live" (MQTT over WebSockets not yet enabled in Phase 1)
    defaultMode: "demo",

    // Thresholds matching railwaySystem.ino baseline
    thresholds: {
        ultrasonicArrivalCm: 25,       // railwaySystem.ino: if (d < 25) t = 1;
        ultrasonicMaxRangeCm: 200,     // display scale max
        staleTelemetryMs: 5000,        // telemetry considered stale after 5s
        irDwellWarningMs: 15000        // suspected stuck sensor if active > 15s
    },

    // Physical track model (unconfirmed — configurable placeholders)
    track: {
        shape: "circular",
        dimensionStatus: "unconfirmed", // "unconfirmed" | "confirmed"
        nominalDiameterCm: null,        // Do not assume 80 cm radius vs diameter
        irSpacingCm: null,              // Required before speed calculation is enabled
        components: [
            {
                id: "ultrasonic",
                name: "Ultrasonic Sensor",
                type: "HC-SR04 / Distance",
                gpio: "TRIG 5 / ECHO 18",
                angleDeg: 215,
                radialOffset: 1.18,
                note: "Measures distance ahead of crossing approach (25 cm arming threshold)."
            },
            {
                id: "ir1",
                name: "IR Sensor 1",
                type: "Digital IR Detector",
                gpio: "GPIO 4",
                angleDeg: 250,
                radialOffset: 0.84,
                note: "Arrival trigger input (active LOW). Arms crossing sequence when ultrasonic < 25 cm."
            },
            {
                id: "gate",
                name: "Crossing Gate (Servo)",
                type: "Servo Actuator",
                gpio: "GPIO 12",
                angleDeg: 285,
                radialOffset: 1.16,
                note: "Commanded angle only (0 deg = Closed, 180 deg = Open). No physical limit switch."
            },
            {
                id: "signal",
                name: "Signal LEDs",
                type: "Red / Green LEDs",
                gpio: "RED 32 / GREEN 14",
                angleDeg: 300,
                radialOffset: 0.82,
                note: "Output state driven by ESP32 arrival/departure sequence."
            },
            {
                id: "buzzer",
                name: "Warning Buzzer",
                type: "720 Hz Piezo/Buzzer",
                gpio: "GPIO 33",
                angleDeg: 315,
                radialOffset: 1.20,
                note: "Non-blocking 350 ms ON / 100 ms OFF warning tone during arrival."
            },
            {
                id: "ir2",
                name: "IR Sensor 2",
                type: "Digital IR Detector",
                gpio: "GPIO 23",
                angleDeg: 345,
                radialOffset: 0.84,
                note: "Departure trigger input (active LOW). Resets gate, signal, and buzzer."
            },
            {
                id: "motor",
                name: "Drive Motor",
                type: "Uninstrumented",
                gpio: "Not in firmware",
                angleDeg: 110,
                radialOffset: 1.0,
                note: "No motor driver GPIO, encoder, or RPM feedback in railwaySystem.ino."
            }
        ]
    }
};
