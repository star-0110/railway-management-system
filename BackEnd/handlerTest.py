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
    )
]


for topic, payload in tests:
    handle_message(topic, payload)