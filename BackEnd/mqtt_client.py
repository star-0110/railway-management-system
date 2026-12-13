import paho.mqtt.client as mqtt
import ssl
from websocket_server import send_to_frontend
from message_handler import handle_message


BROKER = "m181d032.aka.eu-central-1.emqxsl.com"
PORT = 8883

USERNAME = "elskart7"

TOPICS = [
    "railway/sensors",
    "railway/events",
    "railway/status",
    "railway/health"
]


def on_connect(client, userdata, flags, reason_code, properties):

    if reason_code == 0:
        print("Connected successfully!")

        for topic in TOPICS:
            client.subscribe(topic)
            print(f"Subscribed to: {topic}")

    else:
        print(f"Connection failed: {reason_code}")


def on_disconnect(client, userdata, disconnect_flags, reason_code, properties):

    if reason_code != 0:
        print(f"Disconnected unexpectedly! Reason: {reason_code}")
    else:
        print("Disconnected successfully!")


def on_message(client, userdata, message):

    print("New message received!")

    data = handle_message(message.topic, message.payload)

    if data is not None:
        send_to_frontend({
            "topic": message.topic,
            "data": data
        })

def start_mqtt(password):

    client = mqtt.Client(
        callback_api_version=mqtt.CallbackAPIVersion.VERSION2,
        client_id="railway-backend"
    )

    client.reconnect_delay_set(
        min_delay=1,
        max_delay=30
    )

    client.username_pw_set(USERNAME, password)

    client.tls_set_context(ssl.create_default_context())

    client.on_connect = on_connect
    client.on_disconnect = on_disconnect
    client.on_message = on_message

    try:

        print("Connecting to MQTT broker...")

        client.connect(BROKER, PORT, keepalive=15)

        client.loop_start()

        return client

    except Exception:
        client.disconnect()
        raise