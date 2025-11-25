/**
 * Unit Tests for WebSocket Lifecycle
 * Tests WebSocket connection, messaging, and cleanup
 */

import { FastifyInstance } from 'fastify';
import { SocketStream } from '@fastify/websocket';

// Mock Redis before importing WebSocketHandler
const mockRedisInstance = {
    subscribe: jest.fn().mockImplementation((channel, callback) => {
        if (callback) callback(null);
        return Promise.resolve();
    }),
    on: jest.fn().mockReturnThis(),
    unsubscribe: jest.fn().mockResolvedValue(1),
    disconnect: jest.fn().mockResolvedValue(undefined)
};

jest.mock('ioredis', () => {
    return jest.fn().mockImplementation(() => mockRedisInstance);
});

import { WebSocketHandler } from '../src/websocket/handler';

describe('WebSocket Handler', () => {
    let handler: WebSocketHandler;
    let mockFastify: jest.Mocked<Partial<FastifyInstance>>;
    let mockConnection: jest.Mocked<Partial<SocketStream>>;
    let mockSocket: any;

    beforeEach(() => {
        jest.clearAllMocks();

        // Setup mocks
        mockSocket = {
            send: jest.fn(),
            on: jest.fn(),
            close: jest.fn()
        };

        mockConnection = {
            socket: mockSocket
        };

        mockFastify = {
            get: jest.fn()
        };

        handler = new WebSocketHandler();
    });

    /**
     * Test 8: WebSocket handler registers routes correctly
     */
    test('registerRoutes should register WebSocket endpoint', async () => {
        await handler.registerRoutes(mockFastify as FastifyInstance);

        expect(mockFastify.get).toHaveBeenCalledWith(
            '/ws',
            { websocket: true },
            expect.any(Function)
        );
    });

    /**
     * Test 9: WebSocket connection subscribes to Redis channel
     */
    test('handleConnection should subscribe to order-updates channel', async () => {
        await handler.registerRoutes(mockFastify as FastifyInstance);

        // Get the connection handler function
        const connectionHandler = (mockFastify.get as jest.Mock).mock.calls[0][2];

        // Simulate connection
        connectionHandler(mockConnection, {});

        // Wait for async operations
        await new Promise(resolve => setImmediate(resolve));

        // Verify Redis subscription
        expect(mockRedisInstance.subscribe).toHaveBeenCalledWith(
            'order-updates',
            expect.any(Function)
        );
    });

    /**
     * Test 10: WebSocket cleanup on disconnect
     */
    test('WebSocket should clean up Redis subscription on close', async () => {
        await handler.registerRoutes(mockFastify as FastifyInstance);

        const connectionHandler = (mockFastify.get as jest.Mock).mock.calls[0][2];
        connectionHandler(mockConnection, {});

        // Wait for connection setup
        await new Promise(resolve => setImmediate(resolve));

        // Find the 'close' event handler
        const closeHandlerCall = mockSocket.on.mock.calls.find(
            (call: any[]) => call[0] === 'close'
        );

        expect(closeHandlerCall).toBeDefined();

        const closeHandler = closeHandlerCall?.[1];

        // Trigger close event
        if (closeHandler) {
            closeHandler();
        }

        // Verify cleanup
        expect(mockRedisInstance.unsubscribe).toHaveBeenCalledWith('order-updates');
        expect(mockRedisInstance.disconnect).toHaveBeenCalled();
    });
});
