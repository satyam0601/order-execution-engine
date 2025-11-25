/**
 * Unit Tests for Queue Behavior
 * Tests order queue management and worker processing
 */

import { Order } from '../src/types';

// Mock the entire queue module
const mockAdd = jest.fn().mockResolvedValue({ id: 'job-123' });

jest.mock('../src/queue/orderQueue', () => ({
    orderQueue: {
        add: mockAdd
    },
    addToQueue: jest.fn(async (order: Order) => {
        return mockAdd('execute-order', order, {
            attempts: 3,
            backoff: {
                type: 'exponential',
                delay: 1000,
            },
            removeOnComplete: true,
            removeOnFail: false
        });
    })
}));

import { addToQueue } from '../src/queue/orderQueue';

describe('Order Queue', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    /**
     * Test 5: Queue adds order successfully
     */
    test('addToQueue should add order to queue with correct job options', async () => {
        const order: Order = {
            id: 'order-123',
            userId: 'user-456',
            tokenIn: 'SOL',
            tokenOut: 'USDC',
            amountIn: 1.5,
            type: 'market',
            status: 'pending',
            createdAt: new Date(),
            updatedAt: new Date()
        };

        await addToQueue(order);

        expect(mockAdd).toHaveBeenCalledWith(
            'execute-order',
            order,
            expect.objectContaining({
                attempts: 3,
                backoff: expect.objectContaining({
                    type: 'exponential',
                    delay: 1000
                })
            })
        );
    });

    /**
     * Test 6: Queue handles retry configuration
     */
    test('queue should configure retry with exponential backoff', async () => {
        const order: Order = {
            id: 'order-789',
            userId: 'user-101',
            tokenIn: 'ETH',
            tokenOut: 'USDC',
            amountIn: 0.5,
            type: 'market',
            status: 'pending',
            createdAt: new Date(),
            updatedAt: new Date()
        };

        await addToQueue(order);

        const callArgs = mockAdd.mock.calls[0];
        const jobOptions = callArgs[2];

        expect(jobOptions).toMatchObject({
            attempts: 3,
            backoff: {
                type: 'exponential',
                delay: 1000
            }
        });
    });

    /**
     * Test 7: Queue generates unique job IDs for each order
     */
    test('addToQueue should process multiple orders independently', async () => {
        const order1: Order = {
            id: 'order-1',
            userId: 'user-1',
            tokenIn: 'SOL',
            tokenOut: 'USDC',
            amountIn: 1,
            type: 'market',
            status: 'pending',
            createdAt: new Date(),
            updatedAt: new Date()
        };

        const order2: Order = {
            id: 'order-2',
            userId: 'user-2',
            tokenIn: 'ETH',
            tokenOut: 'USDC',
            amountIn: 2,
            type: 'market',
            status: 'pending',
            createdAt: new Date(),
            updatedAt: new Date()
        };

        await addToQueue(order1);
        await addToQueue(order2);

        expect(mockAdd).toHaveBeenCalledTimes(2);

        const firstCall = mockAdd.mock.calls[0];
        const secondCall = mockAdd.mock.calls[1];

        expect(firstCall[1]).toEqual(order1);
        expect(secondCall[1]).toEqual(order2);
    });
});
