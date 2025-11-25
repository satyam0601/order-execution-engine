import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { randomUUID } from 'crypto';
import { addToQueue } from '../queue/orderQueue';
import { db } from '../db';
import { Order } from '../types';

/**
 * Validation schema for order execution requests
 */
const orderSchema = z.object({
    userId: z.string().min(1, 'User ID is required'),
    tokenIn: z.string().min(1, 'Token In is required'),
    tokenOut: z.string().min(1, 'Token Out is required'),
    amountIn: z.number().positive('Amount must be positive'),
});

/**
 * Type for validated order request data
 */
type OrderRequest = z.infer<typeof orderSchema>;

/**
 * POST /api/orders/execute
 * Submit a new order for execution
 */
async function executeOrderHandler(
    request: FastifyRequest,
    reply: FastifyReply
): Promise<{ orderId: string; status: string }> {
    try {
        // Validate request body
        const data = orderSchema.parse(request.body) as OrderRequest;

        // Generate unique order ID
        const orderId = randomUUID();

        // Create order object
        const order: Order = {
            id: orderId,
            userId: data.userId,
            tokenIn: data.tokenIn,
            tokenOut: data.tokenOut,
            amountIn: data.amountIn,
            type: 'market',
            status: 'pending',
            createdAt: new Date(),
            updatedAt: new Date()
        };

        // Save order to database
        await db.createOrder(order);

        // Add order to execution queue
        await addToQueue(order);

        // Log order submission
        console.log(`Order ${orderId} submitted for ${data.userId}: ${data.amountIn} ${data.tokenIn} → ${data.tokenOut}`);

        return { orderId, status: 'pending' };
    } catch (error: any) {
        console.error('Error executing order:', error);

        // Handle Zod validation errors
        if (error instanceof z.ZodError) {
            return reply.status(400).send({
                error: 'Validation failed',
                details: error.errors.map(e => ({
                    field: e.path.join('.'),
                    message: e.message
                }))
            });
        }

        // Handle other errors
        return reply.status(400).send({
            error: error.message || 'Failed to execute order'
        });
    }
}

/**
 * Register all API routes with the Fastify instance
 */
export async function registerRoutes(fastify: FastifyInstance): Promise<void> {
    // POST /api/orders/execute - Submit order for execution
    fastify.post('/api/orders/execute', executeOrderHandler);

    console.log('API routes registered');
    console.log('  POST /api/orders/execute');
}
