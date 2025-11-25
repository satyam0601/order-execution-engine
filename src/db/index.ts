import { Pool } from 'pg';
import { Order, OrderStatus } from '../types';

const pool = new Pool({
    user: process.env.POSTGRES_USER || 'user',
    host: process.env.POSTGRES_HOST || 'localhost',
    database: process.env.POSTGRES_DB || 'orderdb',
    password: process.env.POSTGRES_PASSWORD || 'password',
    port: parseInt(process.env.POSTGRES_PORT || '5432'),
});

export const db = {
    query: (text: string, params?: any[]) => pool.query(text, params),

    async createOrder(order: Order): Promise<void> {
        const query = `
      INSERT INTO orders (id, user_id, token_in, token_out, amount_in, type, status, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    `;
        const values = [
            order.id, order.userId, order.tokenIn, order.tokenOut,
            order.amountIn, order.type, order.status, order.createdAt, order.updatedAt
        ];
        await pool.query(query, values);
    },

    async updateOrderStatus(orderId: string, status: OrderStatus, txHash?: string, price?: number, error?: string): Promise<void> {
        let query = 'UPDATE orders SET status = $2, updated_at = NOW()';
        const values: any[] = [orderId, status];
        let paramIndex = 3;

        if (txHash) {
            query += `, tx_hash = $${paramIndex}`;
            values.push(txHash);
            paramIndex++;
        }
        if (price) {
            query += `, execution_price = $${paramIndex}`;
            values.push(price);
            paramIndex++;
        }
        if (error) {
            query += `, error = $${paramIndex}`;
            values.push(error);
            paramIndex++;
        }

        query += ' WHERE id = $1';
        await pool.query(query, values);
    },

    async getOrder(orderId: string): Promise<Order | null> {
        const res = await pool.query('SELECT * FROM orders WHERE id = $1', [orderId]);
        if (res.rows.length === 0) return null;
        const row = res.rows[0];
        return {
            id: row.id,
            userId: row.user_id,
            tokenIn: row.token_in,
            tokenOut: row.token_out,
            amountIn: parseFloat(row.amount_in),
            type: row.type,
            status: row.status,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
            txHash: row.tx_hash,
            executionPrice: row.execution_price ? parseFloat(row.execution_price) : undefined,
            error: row.error
        };
    }
};
