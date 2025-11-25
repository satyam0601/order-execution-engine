import Fastify from 'fastify';
import websocket from '@fastify/websocket';
import { startWorker } from '../worker';
import { setupWebSocket } from '../websocket/handler';
import { registerRoutes } from './routes';

const fastify = Fastify({ logger: true });

// Register WebSocket plugin
fastify.register(websocket);

/**
 * Start the application server
 * - Registers API routes
 * - Sets up WebSocket handlers
 * - Starts background worker
 * - Listens on port 3000
 */
const start = async () => {
    try {
        // Register API routes
        await fastify.register(registerRoutes);

        // Register WebSocket routes
        await fastify.register(async (fastify) => {
            await setupWebSocket(fastify);
        });

        // Start background worker for order processing
        startWorker();
        console.log('✓ Worker started');

        // Start listening
        await fastify.listen({ port: 3000, host: '0.0.0.0' });
        console.log('✓ Server listening on http://localhost:3000');
    } catch (err) {
        fastify.log.error(err);
        process.exit(1);
    }
};

start();

