import asyncio
import websockets


async def test():

    async with websockets.connect("ws://localhost:8765") as ws:

        print("Connected to WebSocket!")

        while True:
            message = await ws.recv()
            print("Received:", message)


asyncio.run(test())