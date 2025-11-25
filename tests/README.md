# Unit Tests Documentation

## Overview

Comprehensive unit test suite for the Order Execution Engine covering:
- ✅ DEX Routing Logic
- ✅ Queue Behavior  
- ✅ WebSocket Lifecycle

## Test Framework

- **Framework**: Jest 29.7.0
- **TypeScript Support**: ts-jest 29.1.1
- **Test Files**: 3 test suites, 10 test cases
- **Coverage**: Routing, Queue, WebSocket modules

## Running Tests

### Run All Tests
```bash
npm test
```

### Watch Mode (Auto-rerun on changes)
```bash
npm run test:watch
```

### Coverage Report
```bash
npm run test:coverage
```

## Test Suites

### 1. DEX Router Tests (`dex.router.test.ts`)

Tests the DEX routing logic that selects the best exchange for order execution.

#### Test 1: Best Quote Selection
- **What**: Verifies router selects DEX with highest `amountOut`
- **Why**: Ensures users get the best price
- **Coverage**: `getBestQuote()` method

#### Test 2: Order Execution with Best DEX
- **What**: Verifies router routes order to DEX with best quote
- **Why**: Confirms end-to-end routing workflow
- **Coverage**: `executeOrder()` method

#### Test 3: Slippage Protection
- **What**: Verifies 1% slippage protection is applied
- **Why**: Protects users from price fluctuations
- **Coverage**: Slippage calculation logic

#### Test 4: Equal Quotes Handling
- **What**: Tests behavior when multiple DEXes offer same price
- **Why**: Ensures deterministic behavior
- **Coverage**: Edge case handling

---

### 2. Queue Tests (`queue.test.ts`)

Tests the BullMQ queue system that manages order processing.

#### Test 5: Queue Order Addition
- **What**: Verifies orders are correctly added to queue
- **Why**: Ensures queue integration works
- **Coverage**: `addToQueue()` function

#### Test 6: Retry Configuration
- **What**: Verifies exponential backoff retry configuration
- **Why**: Ensures failed orders are retried appropriately
- **Coverage**: Job options (3 attempts, 2s exponential backoff)

#### Test 7: Multiple Order Handling
- **What**: Tests queue handles multiple independent orders
- **Why**: Verifies concurrent order support
- **Coverage**: Queue isolation and independence

---

### 3. WebSocket Tests (`websocket.test.ts`)

Tests the WebSocket handler for real-time order updates.

#### Test 8: Route Registration
- **What**: Verifies WebSocket endpoint is registered
- **Why**: Ensures WebSocket is accessible
- **Coverage**: `registerRoutes()` method

#### Test 9: Redis Subscription
- **What**: Verifies connection subscribes to Redis channel
- **Why**: Ensures updates are received
- **Coverage**: Redis pub/sub integration

#### Test 10: Connection Cleanup
- **What**: Verifies Redis cleanup on disconnect
- **Why**: Prevents memory leaks
- **Coverage**: Disconnect event handler

---

## Test Coverage Summary

| Component | Tests | Coverage |
|-----------|-------|----------|
| **DEX Router** | 4 | Routing logic, best quote, slippage |
| **Queue** | 3 | Order addition, retries, concurrency |
| **WebSocket** | 3 | Registration, subscription, cleanup |
| **Total** | **10** | Core functionality |

## Mocking Strategy

### DEX Implementations
```typescript
jest.mock('../src/dex/raydium');
jest.mock('../src/dex/meteora');
```

### BullMQ Queue
```typescript
jest.mock('bullmq');
```

### Redis Client
```typescript
jest.mock('ioredis');
```

## Test Patterns

### 1. Arrange-Act-Assert (AAA)
```typescript
test('example test', async () => {
    // Arrange - Setup mocks and data
    const mockData = {...};
    
    // Act - Execute the code
    const result = await functionUnderTest();
    
    // Assert - Verify expectations
    expect(result).toBe(expected);
});
```

### 2. Mock Verification
```typescript
// Verify function was called
expect(mockFunction).toHaveBeenCalled();

// Verify function was called with specific args
expect(mockFunction).toHaveBeenCalledWith(arg1, arg2);

// Verify call count
expect(mockFunction).toHaveBeenCalledTimes(2);
```

### 3. Async Testing
```typescript
test('async operation', async () => {
    const result = await asyncFunction();
    expect(result).toBeDefined();
});
```

## Running Individual Test Suites

### Run Router Tests Only
```bash
npm test -- dex.router.test
```

### Run Queue Tests Only
```bash
npm test -- queue.test
```

### Run WebSocket Tests Only
```bash
npm test -- websocket.test
```

## Expected Output

```
PASS  tests/dex.router.test.ts
  DexRouter
    ✓ getBestQuote should return quote with highest amountOut (5 ms)
    ✓ executeOrder should route to DEX with best quote (3 ms)
    ✓ executeOrder should apply 1% slippage protection (2 ms)
    ✓ getBestQuote should handle equal quotes (2 ms)

PASS  tests/queue.test.ts
  Order Queue
    ✓ addToQueue should add order to queue with correct job options (4 ms)
    ✓ queue should configure retry with exponential backoff (2 ms)
    ✓ addToQueue should process multiple orders independently (3 ms)

PASS  tests/websocket.test.ts
  WebSocket Handler
    ✓ registerRoutes should register WebSocket endpoint (3 ms)
    ✓ handleConnection should subscribe to order-updates channel (4 ms)
    ✓ WebSocket should clean up Redis subscription on close (3 ms)

Test Suites: 3 passed, 3 total
Tests:       10 passed, 10 total
Snapshots:   0 total
Time:        2.345 s
```

## Code Coverage Goals

| Metric | Target | Current |
|--------|--------|---------|
| Statements | >80% | TBD* |
| Branches | >75% | TBD* |
| Functions | >80% | TBD* |
| Lines | >80% | TBD* |

*Run `npm run test:coverage` to generate report

## Adding New Tests

### 1. Create Test File
```typescript
// tests/feature.test.ts
import { FeatureClass } from '../src/feature';

describe('FeatureClass', () => {
    test('should do something', () => {
        // Test implementation
    });
});
```

### 2. Follow Naming Convention
- Test files: `*.test.ts`
- Describe blocks: Describe the class/module
- Test names: Start with "should..."

### 3. Update This README
Add documentation for new test suites

## Continuous Integration

### Pre-commit Testing
```json
{
  "scripts": {
    "precommit": "npm test"
  }
}
```

### CI Pipeline
```yaml
# .github/workflows/test.yml
- name: Run Tests
  run: npm test
  
- name: Coverage Check
  run: npm run test:coverage
```

## Troubleshooting

### Tests Hanging
- **Issue**: Tests don't complete
- **Solution**: Ensure all async operations use `await`
- **Check**: Look for promises without `.then()` or `await`

### Mock Not Working
- **Issue**: Mock not being used
- **Solution**: Ensure `jest.mock()` is at top of file
- **Check**: Verify mock path is correct

### Redis Connection Errors
- **Issue**: Real Redis connection attempted
- **Solution**: Verify `jest.mock('ioredis')` is present
- **Check**: Tests should not require real Redis

## Best Practices

### ✅ DO
- Mock external dependencies (Redis, Database)
- Test one thing per test case
- Use descriptive test names
- Clean up mocks with `jest.clearAllMocks()`

### ❌ DON'T
- Test implementation details
- Have tests depend on each other
- Use real external services
- Skip error cases

## Future Test Coverage

### Planned Additions
- [ ] Order Processor tests
- [ ] API Route tests
- [ ] Database layer tests
- [ ] Integration tests
- [ ] E2E tests

## Resources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [Testing Best Practices](https://testingjavascript.com/)
- [Test-Driven Development](https://www.agilealliance.org/glossary/tdd/)

## Maintenance

- **Review**: Monthly review of test coverage
- **Update**: Keep tests updated with code changes
- **Refactor**: Refactor tests when refactoring code
- **Document**: Update this README for new tests
