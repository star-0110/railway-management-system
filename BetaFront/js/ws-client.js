/**
 * Railway Monitoring System — Single-Instance WebSocket Client
 * Connects to the Python Backend (ws://<BACKEND_IP>:8765), parses JSON envelopes
 * { topic, data }, validates safely, and auto-reconnects with backoff.
 */
window.RAILWAY_WS = (() => {
    let socket = null;
    let reconnectTimer = null;
    let reconnectDelayMs = 2000;
    let intentionalClose = false;
    let currentUrl = null;

    const listeners = {
        status: null,
        message: null,
        error: null
    };

    function emitStatus(state, detail = "") {
        if (typeof listeners.status === "function") {
            listeners.status(state, detail);
        }
    }

    function clearReconnect() {
        if (reconnectTimer) {
            clearTimeout(reconnectTimer);
            reconnectTimer = null;
        }
    }

    function scheduleReconnect() {
        clearReconnect();
        if (intentionalClose || !currentUrl) return;
        const maxDelay = (window.RAILWAY_CONFIG && window.RAILWAY_CONFIG.websocket.reconnectMaxMs) || 10000;
        const wait = reconnectDelayMs;
        reconnectDelayMs = Math.min(maxDelay, Math.round(reconnectDelayMs * 1.6));
        emitStatus("disconnected", `Reconnecting in ${(wait / 1000).toFixed(0)}s`);
        reconnectTimer = setTimeout(() => {
            connect(currentUrl);
        }, wait);
    }

    function connect(url) {
        const targetUrl = url || (window.RAILWAY_CONFIG && window.RAILWAY_CONFIG.websocket.url) || "ws://localhost:8765";
        currentUrl = targetUrl;
        intentionalClose = false;
        clearReconnect();

        // Prevent duplicate connections
        if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
            return;
        }

        emitStatus("connecting", targetUrl);

        try {
            socket = new WebSocket(targetUrl);
        } catch (err) {
            emitStatus("disconnected", err.message || "WebSocket init failed");
            scheduleReconnect();
            return;
        }

        socket.onopen = () => {
            reconnectDelayMs = (window.RAILWAY_CONFIG && window.RAILWAY_CONFIG.websocket.reconnectMinMs) || 2000;
            emitStatus("connected", targetUrl);
        };

        socket.onmessage = (event) => {
            let msg;
            try {
                msg = JSON.parse(event.data);
            } catch (err) {
                if (typeof listeners.error === "function") {
                    listeners.error("MALFORMED_JSON", "Received invalid JSON from WebSocket");
                }
                return;
            }

            if (!msg || typeof msg.topic !== "string" || !msg.data || typeof msg.data !== "object") {
                if (typeof listeners.error === "function") {
                    listeners.error("INVALID_ENVELOPE", "WebSocket message missing topic or data object");
                }
                return;
            }

            if (typeof listeners.message === "function") {
                listeners.message(msg.topic, msg.data);
            }
        };

        socket.onerror = () => {
            if (typeof listeners.error === "function") {
                listeners.error("WS_ERROR", `WebSocket error on ${targetUrl}`);
            }
        };

        socket.onclose = () => {
            socket = null;
            if (intentionalClose) {
                emitStatus("disconnected", "Disconnected");
            } else {
                scheduleReconnect();
            }
        };
    }

    function disconnect() {
        intentionalClose = true;
        clearReconnect();
        if (socket) {
            try {
                socket.close();
            } catch (_) {}
            socket = null;
        }
        emitStatus("disconnected", "Disconnected");
    }

    function onStatus(fn) { listeners.status = fn; }
    function onMessage(fn) { listeners.message = fn; }
    function onError(fn) { listeners.error = fn; }

    function isConnected() {
        return Boolean(socket && socket.readyState === WebSocket.OPEN);
    }

    window.addEventListener("beforeunload", () => {
        disconnect();
    });

    return {
        connect,
        disconnect,
        onStatus,
        onMessage,
        onError,
        isConnected
    };
})();
