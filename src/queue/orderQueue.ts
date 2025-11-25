import { Queue } from 'bullmq';
import { Order } from '../types';

const connection = {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379')
};

export const orderQueue = new Queue('order-execution', { connection });

export const addToQueue = async (order: Order) => {
    await orderQueue.add('execute-order', order, {
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 1000,
        },
        removeOnComplete: true,
        removeOnFail: false
    });
};
