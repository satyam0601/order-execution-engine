import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import OrderForm from './components/OrderForm';
import OrderList from './components/OrderList';

export interface Order {
    id: string;
    userId: string;
    tokenIn: string;
    tokenOut: string;
    amountIn: number;
    type: string;
    status: string;
    createdAt: string;
    updatedAt: string;
    errorMessage?: string;
}

interface OrderUpdate {
    orderId: string;
    status: string;
    errorMessage?: string;
}

function App() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [connected, setConnected] = useState(false);
    const wsRef = useRef<WebSocket | null>(null);

    useEffect(() => {
        // Connect to WebSocket
        const ws = new WebSocket('ws://localhost:3000/ws');

        ws.onopen = () => {
            console.log('Connected to WebSocket');
            setConnected(true);
        };

        ws.onmessage = (event) => {
            try {
                const update: OrderUpdate = JSON.parse(event.data);
                console.log('Received update:', update);

                // Update order status
                setOrders(prevOrders => {
                    const existingOrder = prevOrders.find(o => o.id === update.orderId);

                    if (existingOrder) {
                        return prevOrders.map(order =>
                            order.id === update.orderId
                                ? {
                                    ...order,
                                    status: update.status,
                                    errorMessage: update.errorMessage,
                                    updatedAt: new Date().toISOString()
                                }
                                : order
                        );
                    }

                    return prevOrders;
                });
            } catch (error) {
                console.error('Failed to parse WebSocket message:', error);
            }
        };

        ws.onerror = (error) => {
            console.error('WebSocket error:', error);
            setConnected(false);
        };

        ws.onclose = () => {
            console.log('Disconnected from WebSocket');
            setConnected(false);
        };

        wsRef.current = ws;

        return () => {
            ws.close();
        };
    }, []);

    const handleOrderSubmit = async (orderData: {
        userId: string;
        tokenIn: string;
        tokenOut: string;
        amountIn: number;
    }) => {
        try {
            const response = await fetch('/api/orders/execute', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(orderData),
            });

            if (!response.ok) {
                throw new Error('Failed to submit order');
            }

            const result = await response.json();

            // Add new order to the list
            const newOrder: Order = {
                id: result.orderId,
                userId: orderData.userId,
                tokenIn: orderData.tokenIn,
                tokenOut: orderData.tokenOut,
                amountIn: orderData.amountIn,
                type: 'market',
                status: result.status,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };

            setOrders(prevOrders => [newOrder, ...prevOrders]);

            return result;
        } catch (error) {
            console.error('Error submitting order:', error);
            throw error;
        }
    };

    return (
        <div className="App">
            <header className="app-header">
                <div className="header-content">
                    <h1>Order Execution Engine</h1>
                    <div className="connection-status">
                        <div className={`status-indicator ${connected ? 'connected' : 'disconnected'}`}></div>
                        <span>{connected ? 'Connected' : 'Disconnected'}</span>
                    </div>
                </div>
            </header>

            <main className="app-main">
                <div className="container">
                    <div className="grid">
                        <div className="form-section">
                            <OrderForm onSubmit={handleOrderSubmit} />
                        </div>

                        <div className="orders-section">
                            <OrderList orders={orders} />
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

export default App;
