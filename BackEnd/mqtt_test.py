import paho.mqtt.client as mqtt
import ssl
import getpass
import os

BROKER = "m181d032.aka.eu-central-1.emqxsl.com"
PORT = 8883

USERNAME = "elskart7"
PASSWORD = os.environ.get("RAILWAY_MQTT_PASSWORD") or getpass.getpass("MQTT password: ")

TOPIC = "railway/sensors"


client = mqtt.Client(
    callback_api_version=mqtt.CallbackAPIVersion.VERSION2,
    client_id="railway-backend"
)

client.username_pw_set(USERNAME, PASSWORD)

client.tls_set_context(ssl.create_default_context())


def on_connect(client, userdata, flags, reason_code, properties):
    if reason_code == 0:
        print("Connected successfully!")

        client.subscribe(TOPIC)

        print(f"Subscribed to: {TOPIC}")

    else:
        print(f"Connection failed: {reason_code}")


def on_message(client, userdata, message):
    print("New message received!")

    print("Topic:", message.topic)
    print("Payload:", message.payload.decode())


client.on_connect = on_connect
client.on_message = on_message

print("Connecting to MQTT broker...")

client.connect(BROKER, PORT, keepalive=60)

client.loop_forever()