# Order Execution Engine

A high-performance order execution engine with DEX routing, WebSocket real-time updates, and queue-based order processing built with TypeScript, Fastify, BullMQ, and PostgreSQL.

![Tests](https://img.shields.io/badge/tests-10%20passing-brightgreen)
![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)
![Node](https://img.shields.io/badge/Node-18+-green)

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Design Decisions](#design-decisions)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Setup](#setup)
- [Usage](#usage)
- [Testing](#testing)
- [API Documentation](#api-documentation)
- [Development](#development)
- [Docker Deployment](#docker-deployment)

## 🎯 Overview

The Order Execution Engine is a robust system designed to execute cryptocurrency trades by:
1. Accepting order submissions via REST API
2. Routing orders to the best available DEX (Decentralized Exchange)
3. Processing orders asynchronously through a queue system
4. Providing real-time status updates via WebSocket

## ✨ Features

### Core Functionality
- ✅ **Market Order Execution** - Execute orders at current market prices
- ✅ **DEX Routing** - Automatically selects best DEX (Raydium or Meteora)
- ✅ **Price Comparison** - Compares quotes from multiple DEXes
- ✅ **Slippage Protection** - 1% slippage tolerance built-in
- ✅ **Queue System** - BullMQ-based async order processing
- ✅ **Real-time Updates** - WebSocket notifications for order status
- ✅ **Retry Mechanism** - Exponential backoff for failed orders
- ✅ **Database Persistence** - PostgreSQL for order storage

### Technical Features
- ✅ **TypeScript** - Full type safety
- ✅ **Concurrent Processing** - Handle up to 10 orders simultaneously
- ✅ **Rate Limiting** - 100 orders per minute
- ✅ **Docker Support** - Complete containerization
- ✅ **React Frontend** - Web UI for order management
- ✅ **Unit Tests** - 10 comprehensive tests
- ✅ **Modular Architecture** - Clean separation of concerns

## 🏗️ Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (React)                      │
│                    http://localhost:8080                     │
└────────────────────┬────────────────────────────────────────┘
                     │ HTTP/WebSocket
                     ↓
┌─────────────────────────────────────────────────────────────┐
│                    API Server (Fastify)                      │
│  ┌──────────────┐  ┌─────────────┐  ┌──────────────────┐   │
│  │   Routes     │  │  WebSocket  │  │   Validation     │   │
│  │  (REST API)  │  │   Handler   │  │     (Zod)        │   │
│  └──────────────┘  └─────────────┘  └──────────────────┘   │
└────────────────────┬───────────────────────┬────────────────┘
                     │                       │
        ┌────────────┴──────────┐           │
        ↓                       ↓           ↓
┌───────────────┐       ┌──────────────┐  ┌──────────────┐
│  Order Queue  │       │  PostgreSQL  │  │    Redis     │
│   (BullMQ)    │       │   Database   │  │  (Pub/Sub)   │
└───────┬───────┘       └──────────────┘  └──────────────┘
        │
        ↓
┌──────────────────────────────────────────────────────────────┐
│                    Worker Process                            │
│  ┌──────────────────┐        ┌──────────────────┐          │
│  │ Order Processor  │───────→│    DEX Router    │           │
│  │  (Business Logic)│        │ (Raydium/Meteora)│           │
│  └──────────────────┘        └──────────────────┘           │
└──────────────────────────────────────────────────────────────┘
```

### Order Processing Flow

```
1. Order Submission
   ↓
2. Validation (Zod schema)
   ↓
3. Database Storage
   ↓
4. Queue Addition (BullMQ)
   ↓
5. Worker Picks Up Job
   ↓
6. Order Processor
   ├─→ Routing Phase (find best DEX)
   ├─→ Building Phase (construct transaction)
   ├─→ Submission Phase (submit to DEX)
   └─→ Confirmation Phase (verify execution)
   ↓
7. Status Updates (via Redis pub/sub → WebSocket)
   ↓
8. Order Complete
```

## 🎨 Design Decisions

### 1. Modular Architecture

**Decision**: Separate concerns into distinct modules (API, WebSocket, Queue, Order Processing, DEX)

**Rationale**:
- **Maintainability**: Each module has a single responsibility
- **Testability**: Modules can be tested independently
- **Scalability**: Easy to scale specific components
- **Reusability**: Modules can be reused across projects

**Implementation**:
```
src/
├── api/           # HTTP routes and server
├── websocket/     # WebSocket handlers
├── order/         # Order processing logic
├── queue/         # Queue management
├── worker/        # Background job processing
├── dex/           # DEX integrations
└── db/            # Database layer
```

### 2. Queue-Based Processing

**Decision**: Use BullMQ for asynchronous order processing

**Rationale**:
- **Scalability**: Handle bursts of orders without blocking
- **Reliability**: Built-in retry mechanism with exponential backoff
- **Concurrency**: Process multiple orders simultaneously
- **Monitoring**: Job status tracking and observability

**Configuration**:
- **Concurrency**: 10 orders processed simultaneously
- **Rate Limit**: 100 orders per minute
- **Retries**: 3 attempts with exponential backoff

### 3. WebSocket for Real-time Updates

**Decision**: Redis pub/sub + WebSocket for order status updates

**Rationale**:
- **Real-time**: Instant updates to frontend
- **Scalability**: Redis pub/sub handles multiple connections efficiently
- **Decoupling**: Worker publishes updates, server broadcasts to clients
- **Simplicity**: No polling required from frontend

**Pattern**:
```
Worker → Redis Publish → Server Subscribe → WebSocket → Frontend
```

### 4. DEX Router Pattern

**Decision**: Abstract DEX implementations with a common interface

**Rationale**:
- **Extensibility**: Easy to add new DEXes
- **Best Execution**: Compare quotes and select best price
- **Slippage Protection**: Uniform slippage handling across DEXes
- **Testability**: Mock DEX implementations for testing

**Interface**:
```typescript
interface DEX {
    name: string;
    getQuote(tokenIn, tokenOut, amountIn): Promise<Quote>;
    executeSwap(...): Promise<ExecutionResult>;
}
```

### 5. TypeScript Throughout

**Decision**: Full TypeScript with strict mode

**Rationale**:
- **Type Safety**: Catch errors at compile-time
- **Developer Experience**: Better IDE support and autocomplete
- **Refactoring**: Safe refactoring with type checking
- **Documentation**: Types serve as inline documentation

### 6. Database Schema

**Decision**: Simple relational schema with PostgreSQL

**Rationale**:
- **ACID Compliance**: Ensures data consistency
- **Query Performance**: Efficient indexing on order ID and status
- **Reliability**: Battle-tested database
- **Simplicity**: Schema matches domain model

**Schema**:
```sql
CREATE TABLE orders (
    id VARCHAR(255) PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    token_in VARCHAR(10) NOT NULL,
    token_out VARCHAR(10) NOT NULL,
    amount_in DECIMAL NOT NULL,
    type VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL,
    tx_hash VARCHAR(255),
    price DECIMAL,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 🛠️ Technology Stack

### Backend
- **Node.js 18+** - Runtime environment
- **TypeScript 5.3** - Type-safe language
- **Fastify 4.26** - High-performance web framework
- **BullMQ 5.4** - Queue system (Redis-based)
- **PostgreSQL 15** - Relational database
- **Redis 7** - Caching and pub/sub
- **Zod 3.22** - Schema validation
- **ioredis 5.3** - Redis client

### Frontend
- **React 18** - UI framework
- **TypeScript** - Type safety
- **WebSocket API** - Real-time updates
- **Nginx** - Reverse proxy and static serving

### Testing
- **Jest 29** - Testing framework
- **ts-jest** - TypeScript support for Jest
- **10 unit tests** covering routing, queue, and WebSocket

### DevOps
- **Docker** - Containerization
- **Docker Compose** - Multi-container orchestration
- **GitHub Actions** - CI/CD (optional)

## 📁 Project Structure

```
order-execution-engine/
├── src/
│   ├── api/
│   │   ├── routes.ts              # API route handlers
│   │   └── server.ts              # Server initialization
│   ├── websocket/
│   │   └── handler.ts             # WebSocket management
│   ├── order/
│   │   └── processor.ts           # Order processing logic
│   ├── queue/
│   │   └── orderQueue.ts          # Queue configuration
│   ├── worker/
│   │   └── index.ts               # Worker process
│   ├── dex/
│   │   ├── base.ts                # DEX interface
│   │   ├── router.ts              # DEX routing logic
│   │   ├── raydium.ts             # Raydium implementation
│   │   └── meteora.ts             # Meteora implementation
│   ├── db/
│   │   └── index.ts               # Database layer
│   └── types/
│       └── index.ts               # TypeScript types
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── OrderForm.tsx      # Order submission form
│   │   │   └── OrderList.tsx      # Order history
│   │   ├── App.tsx                # Main component
│   │   └── index.tsx              # Entry point
│   ├── Dockerfile                 # Frontend Docker image
│   └── nginx.conf                 # Nginx configuration
├── tests/
│   ├── dex.router.test.ts         # DEX routing tests
│   ├── queue.test.ts              # Queue tests
│   └── websocket.test.ts          # WebSocket tests
├── docker-compose.yml             # Multi-container setup
├── Dockerfile                     # Backend Docker image
├── package.json                   # Dependencies
├── tsconfig.json                  # TypeScript config
├── jest.config.js                 # Jest configuration
└── README.md                      # This file
```

## 🚀 Setup

### Prerequisites

- **Node.js 18+**: [Download](https://nodejs.org/)
- **Docker & Docker Compose**: [Download](https://www.docker.com/)
- **Git**: [Download](https://git-scm.com/)

### Installation

#### Option 1: Docker (Recommended)

```bash
# 1. Clone the repository
git clone <repository-url>
cd order-execution-engine

# 2. Start all services
docker-compose up --build

# Services will be available at:
# - Frontend: http://localhost:8080
# - Backend API: http://localhost:3000
# - PostgreSQL: localhost:5432
# - Redis: localhost:6379
```

#### Option 2: Local Development

```bash
# 1. Clone the repository
git clone <repository-url>
cd order-execution-engine

# 2. Install backend dependencies
npm install

# 3. Install frontend dependencies
cd frontend
npm install
cd ..

# 4. Start PostgreSQL and Redis (via Docker)
docker-compose up -d postgres redis

# 5. Initialize database
psql -h localhost -U user -d orderdb -f init.sql
# Password: password

# 6. Start backend (development mode)
npm run dev

# 7. Start frontend (in another terminal)
cd frontend
npm start

# Services will be available at:
# - Frontend: http://localhost:3000
# - Backend API: http://localhost:3000
```

### Environment Variables

Create a `.env` file in the root directory (optional, defaults are provided):

```env
# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# PostgreSQL
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USER=user
POSTGRES_PASSWORD=password
POSTGRES_DB=orderdb
```

## 📖 Usage

### 1. Submit an Order

**Via Frontend:**
1. Open http://localhost:8080
2. Fill in the order form:
   - User ID: `user-123`
   - Token In: `SOL`
   - Token Out: `USDC`
   - Amount: `1.5`
3. Click "Execute Order"
4. Watch real-time status updates

**Via API:**

```bash
curl -X POST http://localhost:3000/api/orders/execute \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user-123",
    "tokenIn": "SOL",
    "tokenOut": "USDC",
    "amountIn": 1.5
  }'
```

**Response:**
```json
{
  "orderId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "pending"
}
```

### 2. Monitor Order Status

**Via WebSocket:**

```javascript
const ws = new WebSocket('ws://localhost:3000/ws');

ws.onmessage = (event) => {
    const update = JSON.parse(event.data);
    console.log('Order Update:', update);
    // { orderId, status, txHash, price, timestamp }
};
```

**Order Status Flow:**
```
pending → routing → building → submitted → confirmed
                                        ↓
                                     failed
```

## 🧪 Testing

### Run All Tests

```bash
npm test
```

### Run Tests in Watch Mode

```bash
npm run test:watch
```

### Generate Coverage Report

```bash
npm run test:coverage
```

### Test Suites

- **DEX Router Tests** (4 tests): Routing logic and price selection
- **Queue Tests** (3 tests): Order queue management
- **WebSocket Tests** (3 tests): Connection lifecycle

Expected output:
```
PASS  tests/dex.router.test.ts
PASS  tests/queue.test.ts
PASS  tests/websocket.test.ts

Test Suites: 3 passed, 3 total
Tests:       10 passed, 10 total
Time:        ~2.5s
```

## 📚 API Documentation

### POST `/api/orders/execute`

Submit a new order for execution.

**Request Body:**
```json
{
  "userId": "string (required)",
  "tokenIn": "string (required)",
  "tokenOut": "string (required)",
  "amountIn": "number (required, positive)"
}
```

**Response (200 OK):**
```json
{
  "orderId": "uuid",
  "status": "pending"
}
```

**Response (400 Bad Request):**
```json
{
  "error": "Validation failed",
  "details": [
    {
      "field": "amountIn",
      "message": "Amount must be positive"
    }
  ]
}
```

### WebSocket `/ws`

Connect to receive real-time order updates.

**Message Format:**
```json
{
  "orderId": "uuid",
  "status": "confirmed",
  "txHash": "transaction-hash",
  "price": 100.5,
  "timestamp": "2024-01-01T12:00:00Z"
}
```

## 👨‍💻 Development

### Project Scripts

```bash
# Development
npm run dev              # Start with nodemon (auto-reload)

# Production
npm run build            # Compile TypeScript
npm start                # Run compiled code

# Testing
npm test                 # Run tests
npm run test:watch       # Watch mode
npm run test:coverage    # Coverage report

# Frontend
cd frontend
npm start                # Development server
npm run build            # Production build
```

### Adding a New DEX

1. Create new DEX implementation:

```typescript
// src/dex/newdex.ts
import { DEX, Quote, ExecutionResult } from '../types';

export class NewDEX implements DEX {
    name = 'NewDEX';

    async getQuote(tokenIn: string, tokenOut: string, amountIn: number): Promise<Quote> {
        // Implementation
    }

    async executeSwap(...): Promise<ExecutionResult> {
        // Implementation
    }
}
```

2. Register in router:

```typescript
// src/dex/router.ts
import { NewDEX } from './newdex';

constructor() {
    this.dexes = [new Raydium(), new Meteora(), new NewDEX()];
}
```

3. Add tests:

```typescript
// tests/dex.newdex.test.ts
describe('NewDEX', () => {
    // Tests
});
```

## 🐳 Docker Deployment

### Build and Run

```bash
# Build all images
docker-compose build

# Start services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Remove volumes (reset data)
docker-compose down -v
```

### Service Configuration

| Service | Port | Purpose |
|---------|------|---------|
| frontend | 8080 | React UI |
| app (backend) | 3000 | API & WebSocket |
| postgres | 5432 | Database |
| redis | 6379 | Queue & Pub/Sub |

### Production Considerations

1. **Environment Variables**: Use secrets management
2. **Database**: Set up backups and replication
3. **Redis**: Configure persistence
4. **Monitoring**: Add APM and logging
5. **Scaling**: Use load balancer for multiple backend instances

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Quality

- Write tests for new features
- Follow existing code style
- Update documentation
- Ensure all tests pass (`npm test`)

## 📝 License

This project is licensed under the ISC License.

## 🙏 Acknowledgments

- Built with [Fastify](https://www.fastify.io/)
- Queue system powered by [BullMQ](https://docs.bullmq.io/)
- Frontend built with [React](https://react.dev/)
- Tested with [Jest](https://jestjs.io/)

---

**Made with ❤️ for efficient order execution**
