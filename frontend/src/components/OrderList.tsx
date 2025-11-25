import React from 'react';
import './OrderList.css';
import { Order } from '../App';

interface OrderListProps {
    orders: Order[];
}

const OrderList: React.FC<OrderListProps> = ({ orders }) => {
    const getStatusColor = (status: string) => {
        switch (status.toLowerCase()) {
            case 'pending':
                return 'status-pending';
            case 'processing':
                return 'status-processing';
            case 'completed':
                return 'status-completed';
            case 'failed':
                return 'status-failed';
            default:
                return 'status-pending';
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status.toLowerCase()) {
            case 'pending':
                return '⏳';
            case 'processing':
                return '🔄';
            case 'completed':
                return '✓';
            case 'failed':
                return '✗';
            default:
                return '•';
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        });
    };

    return (
        <div className="order-list-container">
            <div className="list-header">
                <h2>Order History</h2>
                <span className="order-count">{orders.length} orders</span>
            </div>

            <div className="order-list">
                {orders.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-icon">📊</div>
                        <h3>No orders yet</h3>
                        <p>Submit your first order to get started</p>
                    </div>
                ) : (
                    orders.map((order) => (
                        <div key={order.id} className="order-item">
                            <div className="order-header-row">
                                <div className="order-id">
                                    <span className="label">Order ID:</span>
                                    <code>{order.id.substring(0, 8)}...</code>
                                </div>
                                <div className={`status-badge ${getStatusColor(order.status)}`}>
                                    <span className="status-icon">{getStatusIcon(order.status)}</span>
                                    <span className="status-text">{order.status}</span>
                                </div>
                            </div>

                            <div className="order-details">
                                <div className="detail-row">
                                    <div className="detail-item">
                                        <span className="detail-label">From</span>
                                        <span className="detail-value">
                                            {order.amountIn} {order.tokenIn}
                                        </span>
                                    </div>
                                    <div className="detail-arrow">→</div>
                                    <div className="detail-item">
                                        <span className="detail-label">To</span>
                                        <span className="detail-value">{order.tokenOut}</span>
                                    </div>
                                </div>

                                <div className="detail-row">
                                    <div className="detail-item">
                                        <span className="detail-label">Type</span>
                                        <span className="detail-value">{order.type}</span>
                                    </div>
                                    <div className="detail-item">
                                        <span className="detail-label">Time</span>
                                        <span className="detail-value">{formatDate(order.createdAt)}</span>
                                    </div>
                                </div>

                                {order.errorMessage && (
                                    <div className="error-message">
                                        <span className="error-icon">⚠️</span>
                                        {order.errorMessage}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default OrderList;
