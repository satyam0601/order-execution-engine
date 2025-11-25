"""
Load Testing Script for Order Execution Engine

Tests:
1. Queue system managing up to 10 concurrent orders
2. Process 10 orders per second

Usage:
    python load_test.py --duration 60 --rate 10 --concurrency 10
"""

import argparse
import asyncio
import json
import random
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass, field
from datetime import datetime
from typing import List, Dict, Optional
import requests
import websockets
from threading import Lock

# Configuration
API_URL = "http://localhost:3000/api/orders/execute"
WS_URL = "ws://localhost:3000/ws"

# Token pairs for testing
TOKEN_PAIRS = [
    ("SOL", "USDC"),
    ("USDC", "SOL"),
    ("ETH", "USDC"),
    ("BTC", "USDC"),
    ("SOL", "ETH"),
]


@dataclass
class OrderResult:
    """Represents the result of a single order submission"""
    order_id: str
    user_id: str
    token_in: str
    token_out: str
    amount_in: float
    submitted_at: float
    response_time: float
    status_code: int
    success: bool
    error_message: Optional[str] = None


@dataclass
class LoadTestMetrics:
    """Collects and calculates load test metrics"""
    total_orders: int = 0
    successful_orders: int = 0
    failed_orders: int = 0
    total_response_time: float = 0.0
    min_response_time: float = float('inf')
    max_response_time: float = 0.0
    response_times: List[float] = field(default_factory=list)
    errors: Dict[str, int] = field(default_factory=dict)
    start_time: float = 0.0
    end_time: float = 0.0
    lock: Lock = field(default_factory=Lock)

    def add_result(self, result: OrderResult):
        """Add a result and update metrics"""
        with self.lock:
            self.total_orders += 1
            
            if result.success:
                self.successful_orders += 1
            else:
                self.failed_orders += 1
                error_key = result.error_message or "Unknown Error"
                self.errors[error_key] = self.errors.get(error_key, 0) + 1

            self.total_response_time += result.response_time
            self.response_times.append(result.response_time)
            self.min_response_time = min(self.min_response_time, result.response_time)
            self.max_response_time = max(self.max_response_time, result.response_time)

    def get_summary(self) -> Dict:
        """Generate test summary"""
        duration = self.end_time - self.start_time
        
        # Calculate percentiles
        sorted_times = sorted(self.response_times)
        p50 = sorted_times[len(sorted_times) // 2] if sorted_times else 0
        p95 = sorted_times[int(len(sorted_times) * 0.95)] if sorted_times else 0
        p99 = sorted_times[int(len(sorted_times) * 0.99)] if sorted_times else 0

        return {
            "duration_seconds": round(duration, 2),
            "total_requests": self.total_orders,
            "successful_requests": self.successful_orders,
            "failed_requests": self.failed_orders,
            "success_rate": round((self.successful_orders / self.total_orders * 100) if self.total_orders > 0 else 0, 2),
            "requests_per_second": round(self.total_orders / duration if duration > 0 else 0, 2),
            "response_times": {
                "min_ms": round(self.min_response_time * 1000, 2),
                "max_ms": round(self.max_response_time * 1000, 2),
                "avg_ms": round((self.total_response_time / self.total_orders * 1000) if self.total_orders > 0 else 0, 2),
                "p50_ms": round(p50 * 1000, 2),
                "p95_ms": round(p95 * 1000, 2),
                "p99_ms": round(p99 * 1000, 2),
            },
            "errors": self.errors
        }


class OrderLoadTester:
    """Load tester for order execution engine"""

    def __init__(self, target_rate: int, max_concurrency: int):
        self.target_rate = target_rate  # orders per second
        self.max_concurrency = max_concurrency
        self.metrics = LoadTestMetrics()

    def submit_order(self, user_id: str) -> OrderResult:
        """Submit a single order and measure response time"""
        token_in, token_out = random.choice(TOKEN_PAIRS)
        amount_in = round(random.uniform(0.1, 10.0), 2)

        order_payload = {
            "userId": user_id,
            "tokenIn": token_in,
            "tokenOut": token_out,
            "amountIn": amount_in
        }

        start_time = time.time()
        
        try:
            response = requests.post(API_URL, json=order_payload, timeout=10)
            response_time = time.time() - start_time

            if response.status_code == 200:
                data = response.json()
                return OrderResult(
                    order_id=data.get("orderId", "unknown"),
                    user_id=user_id,
                    token_in=token_in,
                    token_out=token_out,
                    amount_in=amount_in,
                    submitted_at=start_time,
                    response_time=response_time,
                    status_code=response.status_code,
                    success=True
                )
            else:
                return OrderResult(
                    order_id="",
                    user_id=user_id,
                    token_in=token_in,
                    token_out=token_out,
                    amount_in=amount_in,
                    submitted_at=start_time,
                    response_time=response_time,
                    status_code=response.status_code,
                    success=False,
                    error_message=f"HTTP {response.status_code}"
                )

        except requests.exceptions.Timeout:
            response_time = time.time() - start_time
            return OrderResult(
                order_id="",
                user_id=user_id,
                token_in=token_in,
                token_out=token_out,
                amount_in=amount_in,
                submitted_at=start_time,
                response_time=response_time,
                status_code=0,
                success=False,
                error_message="Request Timeout"
            )
        except Exception as e:
            response_time = time.time() - start_time
            return OrderResult(
                order_id="",
                user_id=user_id,
                token_in=token_in,
                token_out=token_out,
                amount_in=amount_in,
                submitted_at=start_time,
                response_time=response_time,
                status_code=0,
                success=False,
                error_message=str(e)
            )

    def run_load_test(self, duration_seconds: int, verbose: bool = False):
        """Run the load test for specified duration"""
        print(f"\n{'='*70}")
        print(f"LOAD TEST CONFIGURATION")
        print(f"{'='*70}")
        print(f"Target Rate: {self.target_rate} orders/second")
        print(f"Max Concurrency: {self.max_concurrency} concurrent orders")
        print(f"Duration: {duration_seconds} seconds")
        print(f"Expected Total Orders: ~{self.target_rate * duration_seconds}")
        print(f"API Endpoint: {API_URL}")
        print(f"{'='*70}\n")

        self.metrics.start_time = time.time()
        end_time = self.metrics.start_time + duration_seconds

        # Calculate interval between order submissions
        interval = 1.0 / self.target_rate

        order_count = 0
        next_order_time = self.metrics.start_time

        with ThreadPoolExecutor(max_workers=self.max_concurrency) as executor:
            futures = []
            
            while time.time() < end_time:
                current_time = time.time()
                
                # Submit order if we've reached the scheduled time
                if current_time >= next_order_time:
                    user_id = f"load_test_user_{order_count}"
                    future = executor.submit(self.submit_order, user_id)
                    futures.append(future)
                    
                    order_count += 1
                    next_order_time += interval

                    if verbose and order_count % 10 == 0:
                        print(f"[{datetime.now().strftime('%H:%M:%S')}] Submitted {order_count} orders...")

                # Process completed futures
                completed_futures = [f for f in futures if f.done()]
                for future in completed_futures:
                    try:
                        result = future.result()
                        self.metrics.add_result(result)
                        
                        if verbose and result.success:
                            print(f"  ✓ Order {result.order_id[:8]}... - {result.response_time*1000:.2f}ms")
                        elif verbose:
                            print(f"  ✗ Order failed - {result.error_message}")
                    except Exception as e:
                        print(f"  ✗ Exception processing result: {e}")
                    
                    futures.remove(future)

                # Small sleep to prevent CPU spinning
                time.sleep(0.001)

            # Wait for remaining futures to complete
            print("\nWaiting for remaining orders to complete...")
            for future in as_completed(futures):
                try:
                    result = future.result()
                    self.metrics.add_result(result)
                except Exception as e:
                    print(f"  ✗ Exception processing result: {e}")

        self.metrics.end_time = time.time()

    def print_summary(self):
        """Print test summary"""
        summary = self.metrics.get_summary()

        print(f"\n{'='*70}")
        print(f"LOAD TEST RESULTS")
        print(f"{'='*70}")
        print(f"Duration: {summary['duration_seconds']}s")
        print(f"Total Requests: {summary['total_requests']}")
        print(f"Successful: {summary['successful_requests']} ({summary['success_rate']}%)")
        print(f"Failed: {summary['failed_requests']}")
        print(f"Actual Rate: {summary['requests_per_second']} orders/second")
        print(f"\nRESPONSE TIMES:")
        print(f"  Min: {summary['response_times']['min_ms']}ms")
        print(f"  Max: {summary['response_times']['max_ms']}ms")
        print(f"  Avg: {summary['response_times']['avg_ms']}ms")
        print(f"  P50: {summary['response_times']['p50_ms']}ms")
        print(f"  P95: {summary['response_times']['p95_ms']}ms")
        print(f"  P99: {summary['response_times']['p99_ms']}ms")
        
        if summary['errors']:
            print(f"\nERRORS:")
            for error, count in summary['errors'].items():
                print(f"  {error}: {count}")
        
        print(f"{'='*70}")

        # Performance assessment
        print(f"\nPERFORMANCE ASSESSMENT:")
        
        # Check if we met the 10 orders/second requirement
        if summary['requests_per_second'] >= 10:
            print(f"  ✓ PASS: Achieved {summary['requests_per_second']} orders/second (target: 10)")
        else:
            print(f"  ✗ FAIL: Only achieved {summary['requests_per_second']} orders/second (target: 10)")

        # Check success rate
        if summary['success_rate'] >= 95:
            print(f"  ✓ PASS: Success rate {summary['success_rate']}% (target: ≥95%)")
        else:
            print(f"  ✗ FAIL: Success rate {summary['success_rate']}% (target: ≥95%)")

        # Check response times
        if summary['response_times']['p95_ms'] <= 1000:
            print(f"  ✓ PASS: P95 response time {summary['response_times']['p95_ms']}ms (target: ≤1000ms)")
        else:
            print(f"  ⚠ WARN: P95 response time {summary['response_times']['p95_ms']}ms (target: ≤1000ms)")

        print(f"{'='*70}\n")

        return summary

    def save_results(self, filename: str):
        """Save results to JSON file"""
        summary = self.metrics.get_summary()
        
        with open(filename, 'w') as f:
            json.dump(summary, f, indent=2)
        
        print(f"Results saved to {filename}")


async def test_websocket_connection():
    """Test WebSocket connection is working"""
    print(f"Testing WebSocket connection to {WS_URL}...")
    try:
        async with websockets.connect(WS_URL) as websocket:
            print("  ✓ WebSocket connection successful")
            return True
    except Exception as e:
        print(f"  ✗ WebSocket connection failed: {e}")
        return False


def test_api_connection():
    """Test API endpoint is accessible"""
    print(f"Testing API connection to {API_URL}...")
    try:
        # Submit a test order
        response = requests.post(
            API_URL,
            json={
                "userId": "connection_test",
                "tokenIn": "SOL",
                "tokenOut": "USDC",
                "amountIn": 1.0
            },
            timeout=5
        )
        if response.status_code == 200:
            print(f"  ✓ API connection successful (status: {response.status_code})")
            return True
        else:
            print(f"  ⚠ API returned status: {response.status_code}")
            return True  # Still reachable
    except Exception as e:
        print(f"  ✗ API connection failed: {e}")
        return False


def main():
    parser = argparse.ArgumentParser(
        description="Load test the Order Execution Engine",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Run 60-second test at 10 orders/sec with 10 concurrent workers
  python load_test.py --duration 60 --rate 10 --concurrency 10

  # Quick 10-second test
  python load_test.py --duration 10 --rate 5 --concurrency 5

  # Stress test with higher rate
  python load_test.py --duration 120 --rate 20 --concurrency 20 --verbose
        """
    )
    
    parser.add_argument(
        '--duration',
        type=int,
        default=60,
        help='Test duration in seconds (default: 60)'
    )
    
    parser.add_argument(
        '--rate',
        type=int,
        default=10,
        help='Target orders per second (default: 10)'
    )
    
    parser.add_argument(
        '--concurrency',
        type=int,
        default=10,
        help='Maximum concurrent orders (default: 10)'
    )
    
    parser.add_argument(
        '--verbose',
        action='store_true',
        help='Enable verbose output'
    )
    
    parser.add_argument(
        '--output',
        type=str,
        help='Save results to JSON file'
    )
    
    parser.add_argument(
        '--skip-checks',
        action='store_true',
        help='Skip pre-test connection checks'
    )

    args = parser.parse_args()

    # Pre-flight checks
    if not args.skip_checks:
        print("\nRunning pre-flight checks...\n")
        
        api_ok = test_api_connection()
        ws_ok = asyncio.run(test_websocket_connection())
        
        if not api_ok:
            print("\n❌ API endpoint is not accessible. Please ensure the backend is running.")
            return
        
        if not ws_ok:
            print("\n⚠️  WebSocket connection failed, but continuing with HTTP-only test.")
        
        print("\n✓ Pre-flight checks complete\n")
        time.sleep(1)

    # Run load test
    tester = OrderLoadTester(
        target_rate=args.rate,
        max_concurrency=args.concurrency
    )

    try:
        tester.run_load_test(
            duration_seconds=args.duration,
            verbose=args.verbose
        )
    except KeyboardInterrupt:
        print("\n\nTest interrupted by user...")
        tester.metrics.end_time = time.time()

    # Print and save results
    summary = tester.print_summary()
    
    if args.output:
        tester.save_results(args.output)


if __name__ == "__main__":
    # Check dependencies
    try:
        import requests
        import websockets
    except ImportError:
        print("Missing dependencies. Please install:")
        print("  pip install requests websockets")
        exit(1)
    
    main()
