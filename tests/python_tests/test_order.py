import asyncio
import websockets
import requests
import json
import uuid

API_URL = "http://localhost:3000/api/orders/execute"
WS_URL = "ws://localhost:3000/ws"

async def test_order_execution():
    print(f"Connecting to WebSocket: {WS_URL}")
    async with websockets.connect(WS_URL) as websocket:
        print("Connected to WebSocket")

        # Define the order payload
        order_payload = {
            "userId": "user_python_test",
            "tokenIn": "SOL",
            "tokenOut": "USDC",
            "amountIn": 2.5
        }

        print(f"Submitting order: {order_payload}")
        try:
            response = requests.post(API_URL, json=order_payload)
            response.raise_for_status()
            data = response.json()
            order_id = data["orderId"]
            print(f"Order submitted successfully. Order ID: {order_id}")
        except requests.exceptions.RequestException as e:
            print(f"Error submitting order: {e}")
            return

        print("Waiting for updates...")
        while True:
            try:
                message = await asyncio.wait_for(websocket.recv(), timeout=20)
                update = json.loads(message)
                
                if update.get("orderId") == order_id:
                    print(f"Update received: {json.dumps(update, indent=2)}")
                    
                    status = update.get("status")
                    if status == "confirmed":
                        print("Order execution confirmed!")
                        break
                    elif status == "failed":
                        print("Order execution failed!")
                        break
            except asyncio.TimeoutError:
                print("Timeout waiting for updates.")
                break
            except websockets.exceptions.ConnectionClosed:
                print("WebSocket connection closed.")
                break

if __name__ == "__main__":
    # You need to install requests and websockets:
    # pip install requests websockets
    asyncio.run(test_order_execution())
