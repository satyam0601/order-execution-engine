import { DEX, Quote, ExecutionResult } from '../types';

export abstract class BaseDEX implements DEX {
    abstract name: string;

    abstract getQuote(tokenIn: string, tokenOut: string, amountIn: number): Promise<Quote>;
    abstract executeSwap(tokenIn: string, tokenOut: string, amountIn: number, minAmountOut: number): Promise<ExecutionResult>;

    protected async delay(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}
