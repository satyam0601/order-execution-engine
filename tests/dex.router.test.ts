/**
 * Unit Tests for DEX Router
 * Tests routing logic and best quote selection
 */

import { DexRouter } from '../src/dex/router';
import { Raydium } from '../src/dex/raydium';
import { Meteora } from '../src/dex/meteora';

// Mock the DEX implementations
jest.mock('../src/dex/raydium');
jest.mock('../src/dex/meteora');

describe('DexRouter', () => {
    let router: DexRouter;
    let mockRaydium: jest.Mocked<Raydium>;
    let mockMeteora: jest.Mocked<Meteora>;

    beforeEach(() => {
        jest.clearAllMocks();
        router = new DexRouter();

        // Get mocked instances
        mockRaydium = (Raydium as jest.MockedClass<typeof Raydium>).mock.instances[0] as jest.Mocked<Raydium>;
        mockMeteora = (Meteora as jest.MockedClass<typeof Meteora>).mock.instances[0] as jest.Mocked<Meteora>;
    });

    /**
     * Test 1: Router selects best quote (highest amountOut)
     */
    test('getBestQuote should return quote with highest amountOut', async () => {
        // Mock Raydium quote
        mockRaydium.getQuote = jest.fn().mockResolvedValue({
            dexName: 'Raydium',
            price: 100,
            amountOut: 95,
            estimatedFee: 0.25
        });

        // Mock Meteora quote (better price)
        mockMeteora.getQuote = jest.fn().mockResolvedValue({
            dexName: 'Meteora',
            price: 102,
            amountOut: 98, // Higher output
            estimatedFee: 0.20
        });

        const bestQuote = await router.getBestQuote('SOL', 'USDC', 1);

        expect(bestQuote.dexName).toBe('Meteora');
        expect(bestQuote.amountOut).toBe(98);
        expect(mockRaydium.getQuote).toHaveBeenCalledWith('SOL', 'USDC', 1);
        expect(mockMeteora.getQuote).toHaveBeenCalledWith('SOL', 'USDC', 1);
    });

    /**
     * Test 2: Router executes order with best DEX
     */
    test('executeOrder should route to DEX with best quote', async () => {
        // Setup mocks
        mockRaydium.name = 'Raydium';
        mockMeteora.name = 'Meteora';

        mockRaydium.getQuote = jest.fn().mockResolvedValue({
            dexName: 'Raydium',
            price: 100,
            amountOut: 95,
            estimatedFee: 0.25
        });

        mockMeteora.getQuote = jest.fn().mockResolvedValue({
            dexName: 'Meteora',
            price: 102,
            amountOut: 98,
            estimatedFee: 0.20
        });

        mockMeteora.executeSwap = jest.fn().mockResolvedValue({
            success: true,
            txHash: 'mock-tx-hash-123',
            price: 102
        });

        const result = await router.executeOrder('SOL', 'USDC', 1);

        expect(result.success).toBe(true);
        expect(result.txHash).toBe('mock-tx-hash-123');
        expect(mockMeteora.executeSwap).toHaveBeenCalled();

        // Verify slippage protection (99% of quoted amount)
        const callArgs = mockMeteora.executeSwap.mock.calls[0];
        expect(callArgs[3]).toBe(98 * 0.99); // minAmountOut
    });

    /**
     * Test 3: Router applies slippage protection
     */
    test('executeOrder should apply 1% slippage protection', async () => {
        mockRaydium.name = 'Raydium';
        mockMeteora.name = 'Meteora';

        const quotedAmountOut = 100;

        mockRaydium.getQuote = jest.fn().mockResolvedValue({
            dexName: 'Raydium',
            price: 100,
            amountOut: quotedAmountOut,
            estimatedFee: 0.25
        });

        mockMeteora.getQuote = jest.fn().mockResolvedValue({
            dexName: 'Meteora',
            price: 95,
            amountOut: 90,
            estimatedFee: 0.20
        });

        mockRaydium.executeSwap = jest.fn().mockResolvedValue({
            success: true,
            txHash: 'mock-tx',
            price: 100
        });

        await router.executeOrder('SOL', 'USDC', 1);

        const expectedMinAmountOut = quotedAmountOut * 0.99; // 99
        expect(mockRaydium.executeSwap).toHaveBeenCalledWith(
            'SOL',
            'USDC',
            1,
            expectedMinAmountOut
        );
    });

    /**
     * Test 4: Router handles equal quotes correctly
     */
    test('getBestQuote should handle equal quotes', async () => {
        mockRaydium.getQuote = jest.fn().mockResolvedValue({
            dexName: 'Raydium',
            price: 100,
            amountOut: 95,
            estimatedFee: 0.25
        });

        mockMeteora.getQuote = jest.fn().mockResolvedValue({
            dexName: 'Meteora',
            price: 100,
            amountOut: 95, // Same as Raydium
            estimatedFee: 0.25
        });

        const bestQuote = await router.getBestQuote('SOL', 'USDC', 1);

        // Should return one of them (implementation returns first after sort)
        expect(bestQuote.amountOut)
            .toBe(95);
        expect(['Raydium', 'Meteora']).toContain(bestQuote.dexName);
    });
});
