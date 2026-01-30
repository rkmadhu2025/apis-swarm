#!/usr/bin/env python3
"""Quick test script to check server endpoints."""
import os
import requests
import sys
import time

# Load API key from .env if available
def _load_api_key():
    try:
        from dotenv import load_dotenv
        load_dotenv()
    except ImportError:
        pass
    return os.getenv("WEBHOOK_SECRET", "swarmguard_secret_123")

BASE_URL = "http://localhost:8000"
API_KEY = _load_api_key()

def test_endpoint(name, method="GET", url=None, headers=None, json_data=None, timeout=5):
    """Test an endpoint and return result."""
    if url is None:
        url = f"{BASE_URL}/{name}"
    
    print(f"\n{'='*60}")
    print(f"Testing: {name}")
    print(f"URL: {url}")
    print(f"{'='*60}")
    
    try:
        if method == "GET":
            response = requests.get(url, headers=headers, timeout=timeout)
        elif method == "POST":
            response = requests.post(url, headers=headers, json=json_data, timeout=timeout)
        else:
            print(f"❌ Unsupported method: {method}")
            return False
        
        print(f"✅ Status Code: {response.status_code}")
        print(f"Response Time: {response.elapsed.total_seconds():.2f}s")
        
        try:
            data = response.json()
            print(f"Response: {data}")
        except:
            print(f"Response Text: {response.text[:200]}")
        
        return response.status_code < 500
        
    except requests.exceptions.Timeout:
        print(f"❌ TIMEOUT after {timeout}s - Server not responding")
        return False
    except requests.exceptions.ConnectionError:
        print(f"❌ CONNECTION ERROR - Server not reachable")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False

def main():
    print("SwarmGuard AI Server Test Suite")
    print("="*60)
    
    results = []
    
    # Test 1: Health Check
    results.append(("Health Check", test_endpoint("health", timeout=3)))
    
    # Test 2: Readiness Check
    results.append(("Readiness Check", test_endpoint("ready", timeout=3)))
    
    # Test 3: Dashboard
    results.append(("Dashboard", test_endpoint("", timeout=3)))
    
    # Test 4: Webhook (with auth)
    headers = {
        "Content-Type": "application/json",
        "X-API-Key": API_KEY
    }
    json_data = {
        "message": "Test scam message: Pay ₹1000 to account 1234567890"
    }
    results.append(("Webhook (Auth)", test_endpoint("webhook/scam", method="POST", 
                                                     headers=headers, json_data=json_data, timeout=90)))
    
    # Test 5: Intelligence Report
    results.append(("Intelligence Report", test_endpoint("intelligence/report", timeout=10)))
    
    # Summary
    print(f"\n{'='*60}")
    print("TEST SUMMARY")
    print(f"{'='*60}")
    passed = sum(1 for _, result in results if result)
    total = len(results)
    
    for name, result in results:
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status}: {name}")
    
    print(f"\nTotal: {passed}/{total} tests passed")
    
    if passed == 0:
        print("\n⚠️  WARNING: Server appears to be unresponsive!")
        print("   The server process may be stuck or not properly initialized.")
        sys.exit(1)
    elif passed < total:
        print(f"\n⚠️  WARNING: {total - passed} test(s) failed")
        sys.exit(1)
    else:
        print("\n✅ All tests passed!")
        sys.exit(0)

if __name__ == "__main__":
    main()
