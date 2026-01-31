#!/bin/bash

# 1. Install dependencies
echo "Installing dependencies..."
pip install -r requirements.txt --quiet

# 2. Add Gemini API Key if not already present
if [ -z "$GOOGLE_API_KEY" ]; then
  echo "Error: Please set your GOOGLE_API_KEY environment variable."
  exit 1
fi

# 3. Start the FastAPI Server in the background
echo "Starting SwarmGuard AI Server..."
python -m src.server &
SERVER_PID=$!

# Wait for server to start
sleep 5

# 4. Simulate a Scammer Message (n8n Webhook Trigger)
echo "--- Simulating Scammer Message ---"
curl -X POST http://localhost:8000/webhook/scam \
-H "Content-Type: application/json" \
-d '{"message": "I am from FedEx. Your package is held. Pay ₹1000 to bank account 987654321 IFSC HDFC001234. Click: http://scam-pay.me", "session_id": "TEST_SESSION_001"}'

# 5. Fetch Extracted Intelligence Report
echo -e "\n\n--- Fetching Intelligence Report ---"
curl -X GET http://localhost:8000/intelligence/report

# Clean up
kill $SERVER_PID
echo -e "\nSimulation Complete. Check the output above for extracted Bank details and UPI IDs."
