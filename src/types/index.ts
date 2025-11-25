export type OrderType = 'market';

export interface Order {
    id: string;
    userId: string;
    tokenIn: string;
    tokenOut: string;
    amountIn: number;
    type: OrderType;
    status: OrderStatus;
    createdAt: Date;
    updatedAt: Date;
    txHash?: string;
    executionPrice?: number;
    error?: string;
}

export type OrderStatus =
    | 'pending'
    | 'routing'
    | 'building'
    | 'submitted'
    | 'confirmed'
    | 'failed';

export interface Quote {
    dexName: string;
    price: number;
    amountOut: number;
    fee: number;
}

export interface ExecutionResult {
    success: boolean;
    txHash?: string;
    price?: number;
    error?: string;
}

export interface DEX {
    name: string;
    getQuote(tokenIn: string, tokenOut: string, amountIn: number): Promise<Quote>;
    executeSwap(tokenIn: string, tokenOut: string, amountIn: number, minAmountOut: number): Promise<ExecutionResult>;
}
