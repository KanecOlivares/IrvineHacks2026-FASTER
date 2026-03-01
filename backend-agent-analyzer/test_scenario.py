"""
Quick test: load a scenario JSON and chat with the AI, OR compare two JSON files.

Usage:
    # Chat with a cached scenario
    python test_scenario.py scenario1.json
    python test_scenario.py scenario2.json "Why did this fail?"

    # Compare two JSON files (POA json + Deed json)
    python test_scenario.py --poa poa_data.json --deed deed_data.json
    python test_scenario.py --poa poa_data.json --deed deed_data.json "Is the agent authorized?"
"""

import asyncio
import json
import sys
from pathlib import Path

from agent import chat_reply, validate_poa_deed_json

SCENARIOS_DIR = Path(__file__).parent.parent / "sample_data" / "POA_agent_cached_responses"


async def main():
    # --- Two JSON files mode: --poa <file> --deed <file> ---
    if "--poa" in sys.argv:
        poa_path = Path(sys.argv[sys.argv.index("--poa") + 1])
        deed_path = Path(sys.argv[sys.argv.index("--deed") + 1])
        remaining = [a for a in sys.argv[1:] if not a.startswith("--") and a not in (str(poa_path), str(deed_path))]
        question = remaining[0] if remaining else "Can you summarize this case and tell me if there are any issues I need to resolve?"

        with open(poa_path) as f:
            poa_data = json.load(f)
        with open(deed_path) as f:
            deed_data = json.load(f)

        print(f"=== JSON Compare Mode ===")
        print(f"POA : {poa_path}")
        print(f"Deed: {deed_path}")
        print(f"Question: {question}")
        print("=" * 50)
        print("Running validation (1 Haiku API call)...")

        result = await validate_poa_deed_json(poa_data, deed_data)

        print(f"\nStatus : {result['status']} ({result.get('error_type', 'N/A')})")
        print(f"Title  : {result['title']}")
        print(f"Message: {result['message']}")
        print("\nChecklist:")
        for item in result.get("checklist", []):
            icon = "PASS" if item["passed"] else "FAIL"
            print(f"  [{icon}] {item['name']}: {item['detail']}")

        doc_text = json.dumps({"poa_data": poa_data, "deed_data": deed_data}, indent=2)
        reply = await chat_reply(document_text=doc_text, analysis_result=result, message=question, history=[])
        print(f"\nAI Response:\n{reply}")
        return

    # --- Single cached scenario JSON mode ---
    scenario_file = sys.argv[1] if len(sys.argv) > 1 else "scenario1.json"
    question = sys.argv[2] if len(sys.argv) > 2 else "Can you summarize this case and tell me if there are any issues I need to resolve?"

    scenario_path = SCENARIOS_DIR / scenario_file
    if not scenario_path.exists():
        print(f"ERROR: {scenario_path} not found")
        print(f"Available scenarios: {[f.name for f in SCENARIOS_DIR.glob('scenario*.json')]}")
        sys.exit(1)

    # --- Load scenario ---
    with open(scenario_path) as f:
        result = json.load(f)

    print(f"=== Loaded: {scenario_file} ===")
    print(f"Status : {result['status']} ({result.get('error_type', 'N/A')})")
    print(f"Title  : {result['title']}")
    print(f"Escrow : {result['deed_data'].get('escrow_no', 'N/A')}")
    print(f"Question: {question}")
    print("=" * 50)

    # Serialize the structured data as the "document text" so the AI has full context
    document_text = json.dumps({
        "poa_data": result["poa_data"],
        "deed_data": result["deed_data"],
        "checklist": result["checklist"],
        "status": result["status"],
        "error_type": result.get("error_type"),
        "message": result["message"],
        "auto_fix": result.get("auto_fix"),
    }, indent=2)

    # --- Call chat_reply ---
    reply = await chat_reply(
        document_text=document_text,
        analysis_result=result,
        message=question,
        history=[],
    )

    print(f"\nAI Response:\n{reply}")


if __name__ == "__main__":
    asyncio.run(main())
