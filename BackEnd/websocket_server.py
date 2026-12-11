import asyncio
import websockets
import json


connected_clients = set()
server_loop = None


async def handle_client(websocket):

    connected_clients.add(websocket)
    print("Frontend connected!")

    try:
        await websocket.wait_closed()

    finally:
        connected_clients.discard(websocket)
        print("Frontend disconnected!")


async def broadcast_message(message):

    if not connected_clients:
        return

    await asyncio.gather(
        *(client.send(message) for client in connected_clients),
        return_exceptions=True
    )


def send_to_frontend(data):

    if server_loop is None:
        return

    message = json.dumps(data)

    server_loop.call_soon_threadsafe(
        lambda: asyncio.create_task(broadcast_message(message))
    )


async def start_websocket_server():

    global server_loop

    server_loop = asyncio.get_running_loop()

    async with websockets.serve(
        handle_client,
        "0.0.0.0",
        8765
    ):
        print("WebSocket server running on port 8765")

        await asyncio.Future()