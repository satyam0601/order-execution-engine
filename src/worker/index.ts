import { Worker, Job } from 'bullmq';
import { Order } from '../types';
import { OrderProcessor } from '../order/processor';

const connection = {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379')
};

// Create order processor instance
const orderProcessor = new OrderProcessor();

/**
 * Start the BullMQ worker for processing order execution jobs
 * Handles concurrency and rate limiting at the queue level
 */
export const startWorker = () => {
    const worker = new Worker<Order>(
        'order-execution',
        async (job: Job<Order>) => {
            // Delegate order processing to OrderProcessor
            await orderProcessor.processOrder(job.data);
        },
        {
            connection,
            concurrency: 10,                    // Process up to 10 orders concurrently
            limiter: {
                max: 100,                        // Maximum 100 jobs
                duration: 60000                  // Per 60 seconds (100 orders/min)
            }
        }
    );

    // Event: Job completed successfully
    worker.on('completed', (job) => {
        console.log(`✓ Job ${job.id} completed successfully`);
    });

    // Event: Job failed
    worker.on('failed', (job, err) => {
        console.error(`✗ Job ${job?.id} failed: ${err.message}`);
    });

    // Event: Worker error
    worker.on('error', (err: Error) => {
        console.error('Worker error:', err);
    });

    console.log('Order execution worker started');
    console.log('Configuration:');
    console.log(`  - Concurrency: 10 orders`);
    console.log(`  - Rate limit: 100 orders/minute`);

    return worker;
};

