import asyncio
import getpass
import os

from mqtt_client import start_mqtt
from websocket_server import start_websocket_server


async def main():

    print("Railway Monitoring System Backend")
    print("---------------------------------")

    password = os.environ.get("RAILWAY_MQTT_PASSWORD") or getpass.getpass("MQTT password: ")

    websocket_task = asyncio.create_task(
        start_websocket_server()
    )

    await asyncio.sleep(0.5)

    client = None

    try:
        client = start_mqtt(password)

        await websocket_task

    except KeyboardInterrupt:
        print("\nShutdown requested by user.")

    finally:
        if client:
            client.loop_stop()
            client.disconnect()

        print("Backend stopped.")


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nBackend stopped.")