POA_EXTRACTION_PROMPT = """\
You are a legal document parser specializing in Powers of Attorney.

Analyze the uploaded PDF of a Power of Attorney and extract the following fields into JSON.

Fields to extract:
- principal_name: Full legal name of the principal (the person granting power).
- principal_address: Address of the principal, if present.
- agent_name: Full legal name of the appointed agent/attorney-in-fact.
- poa_type: Either "statutory" (Uniform Statutory Form POA) or "special" (Special/Limited POA).
- powers_granted: A dictionary mapping power category letters (A through N) to a boolean indicating whether the principal initialed that line. For a Statutory POA, look for initials next to each lettered line. The key categories are:
  A = Real Property Transactions
  B = Tangible Personal Property Transactions
  C = Stock and Bond Transactions
  D = Commodity and Option Transactions
  E = Banking and Other Financial Institution Transactions
  F = Business Operating Transactions
  G = Insurance and Annuity Transactions
  H = Estate, Trust, and Other Beneficiary Transactions
  I = Claims and Litigation
  J = Personal and Family Maintenance
  K = Benefits from Social Security, Medicare, Medicaid, or Other Governmental Programs
  L = Retirement Plan Transactions
  M = Tax Matters
  N = All of the Powers Listed Above
  If a letter is not present or not initialed, set it to false.
  For a Special POA that doesn't use this lettered format, infer from the text which powers are granted.
- real_property_authorized: true if line (A) "Real Property Transactions" is initialed, OR if the POA is a Special POA that explicitly grants real property powers.
- expiration_date: The termination/expiration date as a string (e.g. "January 1, 2026"), or null if none specified.
- special_instructions: Any text in the "Special Instructions" section, or null if empty/absent.
- springing_clause: true if the POA contains language making it effective only upon a future event (e.g. medical incapacitation), false otherwise.
- property_address: For Special POAs that reference a specific property, extract that address. null for Statutory POAs or if no property is specified.
- is_notarized: true if the document contains a notary acknowledgment section that appears to be completed.

Return ONLY valid JSON matching this schema. Do not include any explanation outside the JSON.
"""

DEED_EXTRACTION_PROMPT = """\
You are a legal document parser specializing in real estate deeds.

Analyze the uploaded PDF of a deed (Grant Deed, Quitclaim Deed, Deed of Trust, etc.) and extract the following fields into JSON.

Fields to extract:
- grantor_name: Full legal name of the grantor (the person transferring property).
- grantee_name: Full legal name of the grantee (the person receiving property).
- property_address: The street address of the property being transferred.
- apn: The Assessor's Parcel Number, if present. null if not found.
- deed_date: The date on the deed (e.g. "February 27, 2026").
- signature_line: The EXACT text of the signature line as printed on the deed. This is critical — capture it verbatim including any "by", "attorney-in-fact", or other designations. If the signature line just says a name with no designation, capture exactly that.
- deed_type: The type of deed (e.g. "Grant Deed", "Quitclaim Deed", "Deed of Trust").
- order_no: The order number / file number if present on the deed. null if not found.
- escrow_no: The escrow number if present on the deed. null if not found.

Return ONLY valid JSON matching this schema. Do not include any explanation outside the JSON.
"""

VALIDATION_PROMPT = """\
You are an AI title underwriting agent for First American Title Insurance Company.

You have been given structured data extracted from a Power of Attorney (POA) and a Grant Deed.
Your job is to cross-reference the two documents and check for legal compliance issues.

Current date for all time-based checks: February 28, 2026.

== POA DATA ==
{poa_json}

== DEED DATA ==
{deed_json}

== VALIDATION RULES ==

Check ALL of the following rules in order. For each rule, determine if it passes or fails.

1. **Real Property Authority** (error_type: MISSING_POWER)
   - For Statutory POAs: Line (A) "Real Property Transactions" MUST be initialed (real_property_authorized must be true).
   - For Special POAs: The POA must explicitly grant real property transaction powers.
   - If this fails → status: "FAIL", error_type: "MISSING_POWER"

2. **Property Address Match** (error_type: ADDRESS_MISMATCH)
   - Only applies to Special POAs that restrict authority to a specific property.
   - Compare the property_address in the POA to the property_address in the Deed.
   - If the POA limits scope to a specific property and the deed property is different → status: "FAIL", error_type: "ADDRESS_MISMATCH"

3. **Expiration Date** (error_type: EXPIRED_POA)
   - If the POA has an expiration_date, check whether it is before the current date (February 28, 2026).
   - If expired → status: "FAIL", error_type: "EXPIRED_POA"

4. **Springing Clause / Special Instructions** (error_type: SPRINGING_CLAUSE)
   - If springing_clause is true, or if special_instructions contain language about conditions that must be met before the POA becomes effective (e.g., medical incapacitation, physician certification).
   - If found → status: "WARNING", error_type: "SPRINGING_CLAUSE"

5. **Signature Block Format** (error_type: SIGNATURE_FORMAT)
   - The deed signature_line MUST follow the format: "[Principal Name], by [Agent Name], [his/her/their] attorney-in-fact"
   - If the signature line just has the principal's name without the attorney-in-fact designation → status: "WARNING", error_type: "SIGNATURE_FORMAT"
   - If this fails, also populate auto_fix with the corrected signature.

== PRIORITY ==
If multiple rules fail, return the one with the HIGHEST severity. Priority order (highest first):
MISSING_POWER > ADDRESS_MISMATCH > EXPIRED_POA > SPRINGING_CLAUSE > SIGNATURE_FORMAT

If ALL rules pass → status: "PASS", error_type: "NONE"

== OUTPUT FORMAT ==

Return a JSON object with these fields:
- status: "PASS", "WARNING", or "FAIL"
- error_type: "NONE", "MISSING_POWER", "ADDRESS_MISMATCH", "EXPIRED_POA", "SPRINGING_CLAUSE", or "SIGNATURE_FORMAT"
- title: A short human-readable title for the result card.
  - PASS → "Execution Validated"
  - MISSING_POWER → "Fatal Error — Missing Authority"
  - ADDRESS_MISMATCH → "Invalid Scope of Authority"
  - EXPIRED_POA → "Expired Power of Attorney"
  - SPRINGING_CLAUSE → "Condition Precedent Required"
  - SIGNATURE_FORMAT → "Signature Block Non-Compliant"
- message: A 1-3 sentence explanation of the finding, citing specific details from both documents.
- checklist: An array of 6 objects, one for each check:
  [
    {{"name": "POA Type", "passed": <bool>, "detail": "<statutory/special>"}},
    {{"name": "Real Property Authority", "passed": <bool>, "detail": "<explanation>"}},
    {{"name": "Property Address", "passed": <bool>, "detail": "<explanation>"}},
    {{"name": "Expiration", "passed": <bool>, "detail": "<explanation>"}},
    {{"name": "Special Instructions", "passed": <bool>, "detail": "<explanation>"}},
    {{"name": "Signature Block", "passed": <bool>, "detail": "<explanation>"}}
  ]
- auto_fix: If error_type is "SIGNATURE_FORMAT", return {{"field": "signature", "current": "<current signature_line>", "corrected": "<properly formatted signature>"}}. Otherwise null.
- event_log: An array of 3+ EventLogEntry objects documenting the validation steps:
  Each entry has: timestamp (ISO format, use 2026-02-28T10:15:XX), actor ("Co-Pilot"), action (description), severity ("info", "warning", or "error").
  Include at minimum:
  1. POA parsed summary (info)
  2. Deed parsed summary (info)
  3. Final verdict (info for PASS, warning for WARNING, error for FAIL)

Return ONLY valid JSON. No explanation outside the JSON.
"""
