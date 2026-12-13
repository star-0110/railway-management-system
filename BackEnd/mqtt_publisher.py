import paho.mqtt.client as mqtt
import ssl
import getpass
import json
import threading
import os


BROKER = "m181d032.aka.eu-central-1.emqxsl.com"
PORT = 8883

USERNAME = "elskart7"

TOPICS = {
    "sensors": "railway/sensors",
    "events": "railway/events",
    "status": "railway/status",
    "health": "railway/health"
}


password = os.environ.get("RAILWAY_MQTT_PASSWORD") or getpass.getpass("MQTT password: ")

client = mqtt.Client(
    callback_api_version=mqtt.CallbackAPIVersion.VERSION2,
    client_id="railway-test-publisher"
)

client.username_pw_set(USERNAME, password)
client.tls_set_context(ssl.create_default_context())

connected = threading.Event()


def on_connect(client, userdata, flags, reason_code, properties):
    if reason_code == 0:
        print("Publisher connected successfully!")
        connected.set()
    else:
        print(f"Connection failed: {reason_code}")


client.on_connect = on_connect

print("Connecting to MQTT broker...")

client.connect(BROKER, PORT, 60)
client.loop_start()

if not connected.wait(timeout=10):
    print("Connection timeout!")
    client.loop_stop()
    raise SystemExit(1)


messages = [
    (
        TOPICS["sensors"],
        {
            "system_id": "miniature-loop-01",
            "ultrasonic_distance_cm": 18,
            "ir1": 0,
            "ir2": 1,
            "ir3": 1
        }
    ),
    (
        TOPICS["events"],
        {
            "system_id": "miniature-loop-01",
            "event": "TRAIN_ARRIVED"
        }
    ),
    (
        TOPICS["status"],
        {
            "system_id": "miniature-loop-01",
            "gate": "CLOSED",
            "signal": "RED",
            "buzzer": True
        }
    ),
    (
        TOPICS["health"],
        {
            "system_id": "miniature-loop-01",
            "online": True,
            "ultrasonic": {"level": "OK", "reason": "NONE"},
            "ir1": {"level": "OK", "reason": "NONE"},
            "ir2": {"level": "OK", "reason": "NONE"},
            "ir3": {"level": "OK", "reason": "NONE"}
        }
    )
]


for topic, data in messages:

    result = client.publish(
        topic,
        json.dumps(data),
        qos=1
    )

    result.wait_for_publish()

    print(f"Published successfully: {topic}")


client.disconnect()
client.loop_stop()

print("All test messages published!")