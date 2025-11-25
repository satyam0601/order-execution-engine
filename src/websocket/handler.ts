import { FastifyInstance } from 'fastify';
import { SocketStream } from '@fastify/websocket';
import Redis from 'ioredis';

/**
 * WebSocket handler for order updates
 * Manages Redis pub/sub and WebSocket connections
 */
export class WebSocketHandler {
    private redisHost: string;
    private redisPort: number;

    constructor() {
        this.redisHost = process.env.REDIS_HOST || 'localhost';
        this.redisPort = parseInt(process.env.REDIS_PORT || '6379');
    }

    /**
     * Register WebSocket routes with Fastify
     */
    async registerRoutes(fastify: FastifyInstance): Promise<void> {
        fastify.get('/ws', { websocket: true }, this.handleConnection.bind(this));
    }

    /**
     * Handle WebSocket connection
     */
    private handleConnection(connection: SocketStream, req: any): void {
        console.log('Client connected to WebSocket');

        // Create dedicated Redis connection for this WebSocket client
        const subRedis = new Redis({
            host: this.redisHost,
            port: this.redisPort
        });

        // Subscribe to order updates channel
        subRedis.subscribe('order-updates', (err) => {
            if (err) {
                console.error('Failed to subscribe to order-updates', err);
                connection.socket.close();
            } else {
                console.log('Subscribed to order-updates channel');
            }
        });

        // Forward messages from Redis to WebSocket client
        subRedis.on('message', (channel, message) => {
            if (channel === 'order-updates') {
                try {
                    connection.socket.send(message);
                } catch (error) {
                    console.error('Error sending message to WebSocket client:', error);
                }
            }
        });

        // Handle Redis errors
        subRedis.on('error', (error) => {
            console.error('Redis subscriber error:', error);
        });

        // Clean up on WebSocket close
        connection.socket.on('close', () => {
            console.log('Client disconnected from WebSocket');
            subRedis.unsubscribe('order-updates');
            subRedis.disconnect();
        });

        // Handle WebSocket errors
        connection.socket.on('error', (error) => {
            console.error('WebSocket error:', error);
            subRedis.unsubscribe('order-updates');
            subRedis.disconnect();
        });
    }
}

/**
 * Initialize and register WebSocket handler
 */
export async function setupWebSocket(fastify: FastifyInstance): Promise<void> {
    const handler = new WebSocketHandler();
    await handler.registerRoutes(fastify);
    console.log('WebSocket handler registered');
}
