import { DEX, Quote, ExecutionResult } from '../types';
import { Raydium } from './raydium';
import { Meteora } from './meteora';

export class DexRouter {
    private dexes: DEX[];

    constructor() {
        this.dexes = [new Raydium(), new Meteora()];
    }

    async getBestQuote(tokenIn: string, tokenOut: string, amountIn: number): Promise<Quote> {
        const quotes = await Promise.all(
            this.dexes.map(dex => dex.getQuote(tokenIn, tokenOut, amountIn))
        );

        // Sort by amountOut descending (best price)
        quotes.sort((a, b) => b.amountOut - a.amountOut);

        return quotes[0];
    }

    async executeOrder(tokenIn: string, tokenOut: string, amountIn: number): Promise<ExecutionResult> {
        const bestQuote = await this.getBestQuote(tokenIn, tokenOut, amountIn);
        const dex = this.dexes.find(d => d.name === bestQuote.dexName);

        if (!dex) {
            return { success: false, error: 'DEX not found' };
        }

        console.log(`Routing order to ${dex.name} with price ${bestQuote.price}`);

        // Slippage protection: minAmountOut = 99% of quoted amount
        const minAmountOut = bestQuote.amountOut * 0.99;

        return dex.executeSwap(tokenIn, tokenOut, amountIn, minAmountOut);
    }
}
