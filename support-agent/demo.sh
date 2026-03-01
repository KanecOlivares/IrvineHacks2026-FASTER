#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <deed_file_path> [question] [support_agent_base_url]"
  echo "Example: $0 ../sample_data/sample_POA_DEED_PAIRS/Scenario1_GrantDeed.pdf \"Why is my insurance so high?\" http://localhost:8010"
  exit 1
fi

DEED_FILE="$1"
QUESTION="${2:-Why is my insurance so high?}"
BASE_URL="${3:-http://localhost:8010}"

if [[ ! -f "$DEED_FILE" ]]; then
  echo "Error: file not found: $DEED_FILE"
  exit 1
fi

if ! command -v curl >/dev/null 2>&1; then
  echo "Error: curl is required"
  exit 1
fi

if ! command -v python3 >/dev/null 2>&1; then
  echo "Error: python3 is required"
  exit 1
fi

parse_json_field() {
  local json_input="$1"
  local field="$2"
  python3 -c 'import json,sys; data=json.loads(sys.argv[1]); print(data.get(sys.argv[2], ""))' "$json_input" "$field"
}

build_message_payload() {
  local message="$1"
  python3 -c 'import json,sys; print(json.dumps({"message": sys.argv[1]}))' "$message"
}

echo "[1/4] Creating session..."
CREATE_RESP="$(curl -sS -X POST "$BASE_URL/sessions")"
SESSION_ID="$(parse_json_field "$CREATE_RESP" "session_id")"

if [[ -z "$SESSION_ID" ]]; then
  echo "Error: could not parse session_id"
  echo "Response: $CREATE_RESP"
  exit 1
fi

echo "Session: $SESSION_ID"

echo "[2/4] Sending initial message..."
MSG_PAYLOAD="$(build_message_payload "$QUESTION")"
MSG1_RESP="$(curl -sS -X POST "$BASE_URL/sessions/$SESSION_ID/message" \
  -H "Content-Type: application/json" \
  -d "$MSG_PAYLOAD")"

echo "Initial response:"
python3 -m json.tool <<< "$MSG1_RESP"

echo "[3/4] Uploading deed file..."
UPLOAD_RESP="$(curl -sS -X POST "$BASE_URL/sessions/$SESSION_ID/upload" \
  -F "file=@$DEED_FILE")"

echo "Upload response:"
python3 -m json.tool <<< "$UPLOAD_RESP"

echo "[4/4] Running analysis message..."
MSG2_RESP="$(curl -sS -X POST "$BASE_URL/sessions/$SESSION_ID/message" \
  -H "Content-Type: application/json" \
  -d "$MSG_PAYLOAD")"

echo "Final normalized response:"
python3 -m json.tool <<< "$MSG2_RESP"

echo "Done."
