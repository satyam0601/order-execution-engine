import React, { useState } from 'react';
import './OrderForm.css';

interface OrderFormProps {
    onSubmit: (orderData: {
        userId: string;
        tokenIn: string;
        tokenOut: string;
        amountIn: number;
    }) => Promise<any>;
}

const OrderForm: React.FC<OrderFormProps> = ({ onSubmit }) => {
    const [userId, setUserId] = useState('user-123');
    const [tokenIn, setTokenIn] = useState('SOL');
    const [tokenOut, setTokenOut] = useState('USDC');
    const [amountIn, setAmountIn] = useState('1');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setSuccess(false);

        try {
            const orderData = {
                userId,
                tokenIn,
                tokenOut,
                amountIn: parseFloat(amountIn),
            };

            await onSubmit(orderData);
            setSuccess(true);

            // Reset success message after 3 seconds
            setTimeout(() => setSuccess(false), 3000);
        } catch (err: any) {
            setError(err.message || 'Failed to submit order');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="order-form-container">
            <div className="form-header">
                <h2>Create Order</h2>
                <p>Execute a market order through the DEX routing engine</p>
            </div>

            <form onSubmit={handleSubmit} className="order-form">
                <div className="form-group">
                    <label htmlFor="userId">User ID</label>
                    <input
                        id="userId"
                        type="text"
                        value={userId}
                        onChange={(e) => setUserId(e.target.value)}
                        placeholder="Enter user ID"
                        required
                    />
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label htmlFor="tokenIn">Token In</label>
                        <input
                            id="tokenIn"
                            type="text"
                            value={tokenIn}
                            onChange={(e) => setTokenIn(e.target.value)}
                            placeholder="e.g., SOL"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="tokenOut">Token Out</label>
                        <input
                            id="tokenOut"
                            type="text"
                            value={tokenOut}
                            onChange={(e) => setTokenOut(e.target.value)}
                            placeholder="e.g., USDC"
                            required
                        />
                    </div>
                </div>

                <div className="form-group">
                    <label htmlFor="amountIn">Amount In</label>
                    <input
                        id="amountIn"
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={amountIn}
                        onChange={(e) => setAmountIn(e.target.value)}
                        placeholder="Enter amount"
                        required
                    />
                </div>

                {error && (
                    <div className="alert alert-error">
                        <span className="alert-icon">⚠️</span>
                        {error}
                    </div>
                )}

                {success && (
                    <div className="alert alert-success">
                        <span className="alert-icon">✓</span>
                        Order submitted successfully!
                    </div>
                )}

                <button
                    type="submit"
                    className="submit-button"
                    disabled={loading}
                >
                    {loading ? (
                        <>
                            <span className="spinner"></span>
                            Processing...
                        </>
                    ) : (
                        'Execute Order'
                    )}
                </button>
            </form>
        </div>
    );
};

export default OrderForm;
