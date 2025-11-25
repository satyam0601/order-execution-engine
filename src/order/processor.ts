import { Order, OrderStatus } from '../types';
import { DexRouter } from '../dex/router';
import { db } from '../db';
import Redis from 'ioredis';

/**
 * OrderProcessor handles the core business logic for processing orders
 * Includes routing, execution, and status updates
 */
export class OrderProcessor {
    private router: DexRouter;
    private redis: Redis;

    constructor() {
        this.router = new DexRouter();
        this.redis = new Redis({
            host: process.env.REDIS_HOST || 'localhost',
            port: parseInt(process.env.REDIS_PORT || '6379')
        });
    }

    /**
     * Process a single order through the full execution pipeline
     * @param order - The order to process
     * @returns Promise<void>
     * @throws Error if execution fails
     */
    async processOrder(order: Order): Promise<void> {
        console.log(`Processing order ${order.id}`);

        try {
            // Step 1: Routing phase
            await this.updateStatus(order.id, 'routing');
            console.log(`Order ${order.id}: Finding best DEX route`);

            // Step 2: Building phase
            await this.updateStatus(order.id, 'building');
            console.log(`Order ${order.id}: Building transaction`);

            // Simulate building time
            await this.simulateBuildingDelay();

            // Step 3: Submit transaction
            await this.updateStatus(order.id, 'submitted');
            console.log(`Order ${order.id}: Transaction submitted`);

            // Step 4: Execute through router
            const result = await this.router.executeOrder(
                order.tokenIn,
                order.tokenOut,
                order.amountIn
            );

            // Step 5: Handle execution result
            if (result.success) {
                await this.handleSuccessfulExecution(order.id, result);
            } else {
                throw new Error(result.error || 'Execution failed');
            }

        } catch (error: any) {
            await this.handleExecutionFailure(order.id, error);
            throw error; // Re-throw to trigger BullMQ retry mechanism
        }
    }

    /**
     * Handle successful order execution
     */
    private async handleSuccessfulExecution(
        orderId: string,
        result: { txHash?: string; price?: number }
    ): Promise<void> {
        await this.updateStatus(orderId, 'confirmed', result.txHash, result.price);
        console.log(`Order ${orderId} confirmed: ${result.txHash}`);
    }

    /**
     * Handle order execution failure
     */
    private async handleExecutionFailure(orderId: string, error: Error): Promise<void> {
        console.error(`Order ${orderId} failed: ${error.message}`);
        await this.updateStatus(
            orderId,
            'failed',
            undefined,
            undefined,
            error.message
        );
    }

    /**
     * Update order status in database and publish to WebSocket via Redis
     */
    private async updateStatus(
        orderId: string,
        status: OrderStatus,
        txHash?: string,
        price?: number,
        errorMessage?: string
    ): Promise<void> {
        // Update database
        await db.updateOrderStatus(orderId, status, txHash, price, errorMessage);

        // Publish update to WebSocket clients via Redis pub/sub
        const update = {
            orderId,
            status,
            txHash,
            price,
            errorMessage,
            timestamp: new Date().toISOString()
        };

        await this.redis.publish('order-updates', JSON.stringify(update));
    }

    /**
     * Simulate transaction building delay
     * In production, this would be actual transaction construction time
     */
    private async simulateBuildingDelay(): Promise<void> {
        await new Promise(resolve => setTimeout(resolve, 500));
    }

    /**
     * Cleanup Redis connection
     */
    async disconnect(): Promise<void> {
        await this.redis.disconnect();
    }
}
