from message_handler import handle_message


tests = [
    # Valid sensor message
    (
        "railway/sensors",
        b'{"system_id":"miniature-loop-01","ultrasonic_distance_cm":18,"ir1":0,"ir2":1,"ir3":1}'
    ),

    # Invalid system ID
    (
        "railway/events",
        b'{"system_id":"unknown-system","event":"TRAIN_ARRIVED"}'
    ),

    # Invalid IR sensor value
    (
        "railway/sensors",
        b'{"system_id":"miniature-loop-01","ultrasonic_distance_cm":18,"ir1":2,"ir2":1,"ir3":1}'
    ),

    # Invalid event
    (
        "railway/events",
        b'{"system_id":"miniature-loop-01","event":"UNKNOWN_EVENT"}'
    ),

    # Invalid gate status
    (
        "railway/status",
        b'{"system_id":"miniature-loop-01","gate":"MOVING","signal":"RED","buzzer":true}'
    ),

    # Invalid signal status
    (
        "railway/status",
        b'{"system_id":"miniature-loop-01","gate":"CLOSED","signal":"BLUE","buzzer":true}'
    ),

    # Invalid buzzer status
    (
        "railway/status",
        b'{"system_id":"miniature-loop-01","gate":"CLOSED","signal":"RED","buzzer":"ON"}'
    ),

    # Valid health message
    (
        "railway/health",
        b'{"system_id":"miniature-loop-01","online":true,"ultrasonic":{"level":"OK","reason":"NONE"},"ir1":{"level":"OK","reason":"NONE"},"ir2":{"level":"FAULT","reason":"WIRE_DISCONNECTED"},"ir3":{"level":"SUSPECT","reason":"STUCK_DETECTING"}}'
    ),

    # Invalid health level
    (
        "railway/health",
        b'{"system_id":"miniature-loop-01","online":true,"ultrasonic":{"level":"BAD","reason":"NONE"},"ir1":{"level":"OK","reason":"NONE"},"ir2":{"level":"OK","reason":"NONE"},"ir3":{"level":"OK","reason":"NONE"}}'
    ),

    # ESP32 Last Will message
    (
        "railway/health",
        b'{"system_id":"miniature-loop-01","online":false}'
    )
]


for topic, payload in tests:
    handle_message(topic, payload)