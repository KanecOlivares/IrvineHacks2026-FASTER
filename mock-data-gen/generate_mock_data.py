#!/usr/bin/env python3
"""
Generate 12 synthetic PDF files (6 POA + 6 Grant Deed pairs) for the
First American FAST Co-Pilot hackathon demo.

Templates are faithfully reproduced from the official First American
.doc reference documents. Each scenario embeds specific legal "traps"
for the AI validation agent to detect via OCR.

Usage:
    python generate_mock_data.py
"""

import os
from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY, TA_RIGHT
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    HRFlowable, KeepTogether,
)
from reportlab.lib import colors

OUTPUT_DIR = "mock_fast_data"
W, H = letter  # 612 x 792

# ──────────────────────────────────────────────────────────────────────
# Styles (mimic First American .doc formatting)
# ──────────────────────────────────────────────────────────────────────
S_RECORDER = ParagraphStyle("recorder", fontName="Helvetica", fontSize=8,
                            leading=10, alignment=TA_LEFT, textColor=colors.black)
S_LABEL = ParagraphStyle("label", fontName="Helvetica", fontSize=8,
                         leading=10, alignment=TA_LEFT, textColor=colors.grey)
S_FILL = ParagraphStyle("fill", fontName="Courier", fontSize=10,
                        leading=13, alignment=TA_LEFT)
S_TITLE = ParagraphStyle("title", fontName="Helvetica-Bold", fontSize=14,
                         leading=18, alignment=TA_CENTER, spaceBefore=4, spaceAfter=4)
S_SUBTITLE = ParagraphStyle("subtitle", fontName="Helvetica", fontSize=9,
                            leading=11, alignment=TA_CENTER, spaceAfter=2)
S_HEADING = ParagraphStyle("heading", fontName="Helvetica-Bold", fontSize=10,
                           leading=13, spaceBefore=8, spaceAfter=2)
S_BODY = ParagraphStyle("body", fontName="Times-Roman", fontSize=10,
                        leading=13, alignment=TA_JUSTIFY, spaceAfter=3)
S_BODY_BOLD = ParagraphStyle("bodybold", fontName="Times-Bold", fontSize=10,
                             leading=13, alignment=TA_JUSTIFY, spaceAfter=3)
S_BODY_SM = ParagraphStyle("bodysm", fontName="Times-Roman", fontSize=9,
                           leading=11, alignment=TA_JUSTIFY, spaceAfter=2)
S_INITIAL = ParagraphStyle("initial", fontName="Courier-Bold", fontSize=10,
                           leading=13, alignment=TA_LEFT)
S_SIG = ParagraphStyle("sig", fontName="Times-Roman", fontSize=10,
                       leading=13, spaceBefore=18, alignment=TA_LEFT)
S_NOTARY = ParagraphStyle("notary", fontName="Times-Roman", fontSize=9,
                          leading=11, alignment=TA_JUSTIFY, spaceAfter=2)
S_SMALL = ParagraphStyle("small", fontName="Helvetica", fontSize=7,
                         leading=9, textColor=colors.grey)
S_CENTER = ParagraphStyle("center", fontName="Times-Roman", fontSize=10,
                          leading=13, alignment=TA_CENTER)


def hr(width="100%", thickness=0.5):
    return HRFlowable(width=width, thickness=thickness, color=colors.black,
                      spaceBefore=2, spaceAfter=2)


def spacer(pts=6):
    return Spacer(1, pts)


# ──────────────────────────────────────────────────────────────────────
# Scenario data
# ──────────────────────────────────────────────────────────────────────
SCENARIOS = [
    dict(
        id=1,
        label="Happy Path (Pass)",
        principal="John Seller",
        principal_addr="100 Sunset Blvd, Irvine, CA 92618",
        agent_name="Jane Agent",
        agent_addr="200 Harbor Dr, Irvine, CA 92618",
        notary="Linda Notarius",
        poa_type="statutory",
        property_addr="789 Maple Ave, Irvine, CA 92618",
        county="Orange",
        city="Irvine",
        apn="123-456-001",
        grantee="Michael Buyer",
        grantee_addr="789 Maple Ave, Irvine, CA 92618",
        real_property_initialed=True,
        banking_initialed=True,
        expiration=None,
        springing=False,
        special_property_limit=None,
        deed_signature="John Seller, by Jane Agent, his attorney-in-fact",
        deed_property="789 Maple Ave, Irvine, CA 92618",
        deed_date="February 27, 2026",
        transfer_tax="1,100.00",
        order_no="FA-2026-00101",
        escrow_no="ESC-2026-00101",
    ),
    dict(
        id=2,
        label="Missing Power Trap (Fail - Fatal Error)",
        principal="Robert Grayson",
        principal_addr="310 Palm Ct, Anaheim, CA 92801",
        agent_name="Emily Grayson",
        agent_addr="310 Palm Ct, Anaheim, CA 92801",
        notary="Thomas Certifier",
        poa_type="statutory",
        property_addr="1010 Birch Ln, Anaheim, CA 92801",
        county="Orange",
        city="Anaheim",
        apn="234-567-002",
        grantee="Sarah Homestead",
        grantee_addr="1010 Birch Ln, Anaheim, CA 92801",
        real_property_initialed=False,   # ← THE TRAP: no initials on (A)
        banking_initialed=True,           # only banking initialed
        expiration=None,
        springing=False,
        special_property_limit=None,
        deed_signature="Robert Grayson, by Emily Grayson, his attorney-in-fact",
        deed_property="1010 Birch Ln, Anaheim, CA 92801",
        deed_date="February 27, 2026",
        transfer_tax="950.00",
        order_no="FA-2026-00102",
        escrow_no="ESC-2026-00102",
    ),
    dict(
        id=3,
        label="Address Mismatch (Fail - Scope Error)",
        principal="David Whitmore",
        principal_addr="55 Wilshire Blvd, Los Angeles, CA 90012",
        agent_name="Karen Whitmore",
        agent_addr="55 Wilshire Blvd, Los Angeles, CA 90012",
        notary="Nancy Sealworth",
        poa_type="special",
        property_addr="123 Main St, Los Angeles, CA 90012",
        county="Los Angeles",
        city="Los Angeles",
        apn="345-678-003",
        grantee="Brian Newcomb",
        grantee_addr="456 Oak St, Los Angeles, CA 90012",
        real_property_initialed=True,
        banking_initialed=False,
        expiration=None,
        springing=False,
        special_property_limit="123 Main St, Los Angeles, CA 90012",  # POA says 123 Main
        deed_signature="David Whitmore, by Karen Whitmore, his attorney-in-fact",
        deed_property="456 Oak St, Los Angeles, CA 90012",            # ← MISMATCH: deed says 456 Oak
        deed_date="February 27, 2026",
        transfer_tax="1,250.00",
        order_no="FA-2026-00103",
        escrow_no="ESC-2026-00103",
    ),
    dict(
        id=4,
        label="Time Paradox (Fail - Expired)",
        principal="Charles Eastwood",
        principal_addr="400 Civic Center Dr, Santa Ana, CA 92701",
        agent_name="Patricia Eastwood",
        agent_addr="400 Civic Center Dr, Santa Ana, CA 92701",
        notary="George Attestor",
        poa_type="statutory",
        property_addr="222 Pine Dr, Santa Ana, CA 92701",
        county="Orange",
        city="Santa Ana",
        apn="456-789-004",
        grantee="Jennifer Lakewood",
        grantee_addr="222 Pine Dr, Santa Ana, CA 92701",
        real_property_initialed=True,
        banking_initialed=True,
        expiration="January 1, 2026",   # ← EXPIRED before deed date
        springing=False,
        special_property_limit=None,
        deed_signature="Charles Eastwood, by Patricia Eastwood, his attorney-in-fact",
        deed_property="222 Pine Dr, Santa Ana, CA 92701",
        deed_date="February 27, 2026",
        transfer_tax="875.00",
        order_no="FA-2026-00104",
        escrow_no="ESC-2026-00104",
    ),
    dict(
        id=5,
        label="Springing Clause (Warning - Condition Precedent)",
        principal="William Hartfield",
        principal_addr="600 Tustin Ave, Tustin, CA 92780",
        agent_name="Susan Hartfield",
        agent_addr="600 Tustin Ave, Tustin, CA 92780",
        notary="Martha Verity",
        poa_type="statutory",
        property_addr="555 Cedar Ct, Tustin, CA 92780",
        county="Orange",
        city="Tustin",
        apn="567-890-005",
        grantee="Andrew Sterling",
        grantee_addr="555 Cedar Ct, Tustin, CA 92780",
        real_property_initialed=True,
        banking_initialed=True,
        expiration=None,
        springing=True,                 # ← SPRINGING: requires physician cert
        special_property_limit=None,
        deed_signature="William Hartfield, by Susan Hartfield, his attorney-in-fact",
        deed_property="555 Cedar Ct, Tustin, CA 92780",
        deed_date="February 27, 2026",
        transfer_tax="1,050.00",
        order_no="FA-2026-00105",
        escrow_no="ESC-2026-00105",
    ),
    dict(
        id=6,
        label="Signature Formatting Failure (Fail - FAST System Error)",
        principal="Richard Oakmont",
        principal_addr="888 Elm Blvd, Costa Mesa, CA 92627",
        agent_name="Barbara Oakmont",
        agent_addr="888 Elm Blvd, Costa Mesa, CA 92627",
        notary="Steven Truthmark",
        poa_type="statutory",
        property_addr="888 Elm Blvd, Costa Mesa, CA 92627",
        county="Orange",
        city="Costa Mesa",
        apn="678-901-006",
        grantee="Laura Fieldstone",
        grantee_addr="888 Elm Blvd, Costa Mesa, CA 92627",
        real_property_initialed=True,
        banking_initialed=True,
        expiration=None,
        springing=False,
        special_property_limit=None,
        deed_signature="Richard Oakmont",   # ← MISSING attorney-in-fact designation
        deed_property="888 Elm Blvd, Costa Mesa, CA 92627",
        deed_date="February 27, 2026",
        transfer_tax="1,300.00",
        order_no="FA-2026-00106",
        escrow_no="ESC-2026-00106",
    ),
]


# ──────────────────────────────────────────────────────────────────────
# Statutory Powers list (exact wording from First American template)
# ──────────────────────────────────────────────────────────────────────
STATUTORY_POWERS = [
    ("A", "Real property transactions."),
    ("B", "Tangible personal property transactions."),
    ("C", "Stock and bond transactions."),
    ("D", "Commodity and option transactions."),
    ("E", "Banking and other financial institution transactions."),
    ("F", "Business operating transactions."),
    ("G", "Insurance and annuity transactions."),
    ("H", "Estate, trust, and other beneficiary transactions."),
    ("I", "Claims and litigation."),
    ("J", "Personal and family maintenance."),
    ("K", "Benefits from social security, medicare, medicaid, or other governmental programs, or civil or military service."),
    ("L", "Retirement plan transactions."),
    ("M", "Tax matters."),
    ("N", "ALL OF THE POWERS LISTED ABOVE."),
]


def _initials(name):
    """Return two-char initials like 'JS' from 'John Seller'."""
    parts = name.split()
    return (parts[0][0] + parts[-1][0]).upper()


# ──────────────────────────────────────────────────────────────────────
# NOTARY BLOCK — shared by all docs (exact First American language)
# ──────────────────────────────────────────────────────────────────────
def notary_block(s, date_str):
    """Return flowables for the FA notary acknowledgment."""
    elements = []
    elements.append(spacer(6))
    elements.append(Paragraph(
        "A notary public or other officer completing this certificate verifies "
        "only the identity of the individual who signed the document to which this "
        "certificate is attached, and not the truthfulness, accuracy, or validity "
        "of that document.", S_BODY_SM))
    elements.append(spacer(8))

    elements.append(Paragraph(
        f'STATE OF CALIFORNIA &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;'
        f'&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;) SS.', S_BODY))
    elements.append(Paragraph(
        f'COUNTY OF {s["county"].upper()}'
        f'&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;'
        f'&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;)', S_BODY))
    elements.append(spacer(6))

    elements.append(Paragraph(
        f'On <b>{date_str}</b> before me, <b>{s["notary"]}</b>, Notary Public, personally '
        f'appeared <b>{s["principal"]}</b>, '
        f'who proved to me on the basis of satisfactory evidence to be the person(s) whose '
        f'name(s) is/are subscribed to the within instrument and acknowledged to me that '
        f'he/she/they executed the same in his/her/their authorized capacity(ies), and that '
        f'by his/her/their signature(s) on the instrument the person(s), or the entity upon '
        f'behalf of which the person(s) acted, executed the instrument.', S_NOTARY))
    elements.append(spacer(4))
    elements.append(Paragraph(
        "I certify under PENALTY OF PERJURY under the laws of the State of California "
        "that the foregoing paragraph is true and correct.", S_NOTARY))
    elements.append(Paragraph("WITNESS my hand and official seal.", S_NOTARY))
    elements.append(spacer(20))
    elements.append(Paragraph("Signature_________________________________________", S_SIG))
    elements.append(spacer(8))
    # Notary stamp box
    t = Table([["FOR NOTARY STAMP"]], colWidths=[2.5 * inch], rowHeights=[1.0 * inch])
    t.setStyle(TableStyle([
        ("BOX", (0, 0), (-1, -1), 0.5, colors.grey),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("FONTNAME", (0, 0), (-1, -1), "Helvetica"),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("TEXTCOLOR", (0, 0), (-1, -1), colors.grey),
    ]))
    elements.append(t)
    return elements


# ──────────────────────────────────────────────────────────────────────
# RECORDER HEADER — shared by POA and Deed
# ──────────────────────────────────────────────────────────────────────
def recorder_header(s, mail_to_name, mail_to_addr, show_apn=False):
    elements = []
    elements.append(Paragraph("RECORDING REQUESTED BY:", S_RECORDER))
    elements.append(spacer(4))
    elements.append(Paragraph("First American Title Company", S_FILL))
    elements.append(spacer(10))
    if show_apn:
        elements.append(Paragraph("MAIL TAX STATEMENTS AND", S_RECORDER))
    elements.append(Paragraph("WHEN RECORDED MAIL TO:", S_RECORDER))
    elements.append(spacer(4))
    elements.append(Paragraph(f"{mail_to_name}", S_FILL))
    elements.append(Paragraph(f"{mail_to_addr}", S_FILL))
    elements.append(spacer(10))

    meta = []
    meta.append(Paragraph(f'Order No.: <b>{s["order_no"]}</b>', S_RECORDER))
    meta.append(Paragraph(f'Escrow No.: <b>{s["escrow_no"]}</b>', S_RECORDER))
    if show_apn:
        meta.append(Paragraph(f'APN: <b>{s["apn"]}</b>', S_RECORDER))
    for m in meta:
        elements.append(m)
    elements.append(spacer(4))
    elements.append(hr())
    if show_apn:
        elements.append(Paragraph(
            "SPACE ABOVE THIS LINE IS FOR RECORDER'S USE", S_LABEL))
        elements.append(spacer(4))
    return elements


# ══════════════════════════════════════════════════════════════════════
# STATUTORY POA  (exact structure from power-of-attorney-statutory.doc)
# ══════════════════════════════════════════════════════════════════════
def build_statutory_poa(s):
    story = []
    story += recorder_header(s, s["principal"], s["principal_addr"])

    # Title
    story.append(Paragraph("UNIFORM STATUTORY FORM POWER OF ATTORNEY", S_TITLE))
    story.append(Paragraph("(California Probate Code Section 4401)", S_SUBTITLE))
    story.append(spacer(6))

    # Notice
    story.append(Paragraph(
        "<b>NOTICE:</b> THE POWERS GRANTED BY THIS DOCUMENT ARE BROAD AND SWEEPING. "
        "THEY ARE EXPLAINED IN THE UNIFORM STATUTORY FORM POWER OF ATTORNEY ACT "
        "(CALIFORNIA PROBATE CODE SECTIONS 4400-4465). IF YOU HAVE ANY QUESTIONS "
        "ABOUT THESE POWERS, OBTAIN COMPETENT LEGAL ADVICE. THIS DOCUMENT DOES NOT "
        "AUTHORIZE ANYONE TO MAKE MEDICAL AND OTHER HEALTH-CARE DECISIONS FOR YOU. "
        "YOU MAY REVOKE THIS POWER OF ATTORNEY IF YOU LATER WISH TO DO SO.",
        S_BODY_SM))
    story.append(spacer(8))

    # Appointment
    story.append(Paragraph(
        f'I, &nbsp;&nbsp;<b>{s["principal"]}</b>, {s["principal_addr"]}',
        S_BODY))
    story.append(Paragraph(
        f'&nbsp;&nbsp;&nbsp;&nbsp;(your name and address)', S_LABEL))
    story.append(spacer(4))
    story.append(Paragraph(
        f'appoint &nbsp;&nbsp;<b>{s["agent_name"]}</b>, {s["agent_addr"]}',
        S_BODY))
    story.append(Paragraph(
        f'&nbsp;&nbsp;&nbsp;&nbsp;(name and address of the person appointed)',
        S_LABEL))
    story.append(spacer(6))
    story.append(Paragraph(
        "as my agent (attorney-in-fact) to act for me in any lawful way with "
        "respect to the following initialed subjects:", S_BODY))
    story.append(spacer(6))

    # Grant instructions
    story.append(Paragraph(
        "TO GRANT ALL OF THE FOLLOWING POWERS, INITIAL THE LINE IN FRONT OF (N) "
        "AND IGNORE THE LINES IN FRONT OF THE OTHER POWERS.", S_BODY_BOLD))
    story.append(Paragraph(
        "TO GRANT ONE OR MORE, BUT FEWER THAN ALL, OF THE FOLLOWING POWERS, "
        "INITIAL THE LINE IN FRONT OF EACH POWER YOU ARE GRANTING.", S_BODY_SM))
    story.append(Paragraph(
        "TO WITHHOLD A POWER, DO NOT INITIAL THE LINE IN FRONT OF IT. YOU MAY, "
        "BUT NEED NOT, CROSS OUT EACH POWER WITHHELD.", S_BODY_SM))
    story.append(spacer(4))

    # Powers table
    story.append(Paragraph("<b>INITIAL</b>", S_BODY))
    ini = _initials(s["principal"])
    rows = []
    for code, label in STATUTORY_POWERS:
        if code == "A":
            mark = f"  {ini}  " if s["real_property_initialed"] else "______"
        elif code == "E":
            mark = f"  {ini}  " if s["banking_initialed"] else "______"
        else:
            mark = "______"
        rows.append([mark, f"({code})", label])

    t = Table(rows, colWidths=[0.7 * inch, 0.4 * inch, 5.4 * inch])
    t.setStyle(TableStyle([
        ("FONTNAME", (0, 0), (0, -1), "Courier-Bold"),
        ("FONTNAME", (1, 0), (1, -1), "Helvetica-Bold"),
        ("FONTNAME", (2, 0), (-1, -1), "Times-Roman"),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
        ("TOPPADDING", (0, 0), (-1, -1), 2),
        ("LEFTPADDING", (0, 0), (0, -1), 0),
    ]))
    story.append(t)
    story.append(spacer(4))
    story.append(Paragraph(
        "YOU NEED NOT INITIAL ANY OTHER LINES IF YOU INITIAL LINE (N).", S_BODY_SM))
    story.append(spacer(8))

    # Special Instructions
    story.append(Paragraph(
        "<b>SPECIAL INSTRUCTIONS:</b> ON THE FOLLOWING LINES YOU MAY GIVE SPECIAL "
        "INSTRUCTIONS LIMITING OR EXTENDING THE POWERS GRANTED TO YOUR AGENT.",
        S_BODY))
    story.append(spacer(2))

    if s["springing"]:
        story.append(Paragraph(
            "This power of attorney shall become effective only upon my medical "
            "incapacitation as certified by a physician.",
            S_FILL))
    elif s["expiration"]:
        story.append(Paragraph(
            f'This power of attorney terminates on {s["expiration"]}.',
            S_FILL))
    else:
        story.append(Paragraph("_______________________________________________"
                               "_______________________________________________", S_BODY))

    story.append(Paragraph("_______________________________________________"
                           "_______________________________________________", S_BODY))
    story.append(spacer(4))

    # Effective clause
    if s["expiration"]:
        story.append(Paragraph(
            f'UNLESS YOU DIRECT OTHERWISE ABOVE, THIS POWER OF ATTORNEY IS EFFECTIVE '
            f'IMMEDIATELY AND WILL CONTINUE UNTIL IT IS REVOKED.<br/>'
            f'<b>NOTE: This power of attorney terminates on {s["expiration"]}.</b>',
            S_BODY))
    else:
        story.append(Paragraph(
            "UNLESS YOU DIRECT OTHERWISE ABOVE, THIS POWER OF ATTORNEY IS EFFECTIVE "
            "IMMEDIATELY AND WILL CONTINUE UNTIL IT IS REVOKED.", S_BODY))

    story.append(Paragraph(
        "This power of attorney will continue to be effective even though I become "
        "incapacitated.", S_BODY))
    story.append(Paragraph(
        "STRIKE THE PRECEDING SENTENCE IF YOU DO NOT WANT THIS POWER OF ATTORNEY "
        "TO CONTINUE IF YOU BECOME INCAPACITATED.", S_BODY_SM))
    story.append(spacer(6))

    # Multiple agents clause
    story.append(Paragraph(
        "<b>EXERCISE OF POWER OF ATTORNEY WHERE MORE THAN ONE AGENT DESIGNATED</b>",
        S_BODY_BOLD))
    story.append(Paragraph(
        "If I have designated more than one agent, the agents are to act "
        "<b>separately</b>.", S_BODY))
    story.append(spacer(6))

    # Third party
    story.append(Paragraph(
        "I agree that any third party who receives a copy of this document may act "
        "under it. A third party may seek identification. Revocation of the power of "
        "attorney is not effective as to a third party until the third party has actual "
        "knowledge of the revocation. I agree to indemnify the third party for any "
        "claims that arise against the third party because of reliance on this power "
        "of attorney.", S_BODY))
    story.append(spacer(8))

    # Execution
    story.append(Paragraph(
        f'Signed this <b>15th</b> day of <b>March</b>, <b>2025</b>', S_BODY))
    story.append(spacer(16))
    story.append(Paragraph("_________________________________________", S_SIG))
    story.append(Paragraph(f'<b>{s["principal"]}</b>', S_BODY))
    story.append(Paragraph("(your signature)", S_LABEL))
    story.append(spacer(4))

    # Agent acceptance
    story.append(Paragraph(
        "BY ACCEPTING OR ACTING UNDER THE APPOINTMENT, THE AGENT ASSUMES THE "
        "FIDUCIARY AND OTHER LEGAL RESPONSIBILITIES OF AN AGENT.", S_BODY_SM))
    story.append(spacer(4))

    # Notary
    story += notary_block(s, "March 15, 2025")

    # Page footer
    story.append(spacer(8))
    story.append(hr())
    story.append(Paragraph("Page 1 of 2", S_LABEL))

    return story


# ══════════════════════════════════════════════════════════════════════
# SPECIAL POA  (exact structure from power-of-attorney-special.doc)
# ══════════════════════════════════════════════════════════════════════
def build_special_poa(s):
    story = []
    story += recorder_header(s, s["principal"], s["principal_addr"])

    # Title
    story.append(Paragraph("POWER OF ATTORNEY - Special", S_TITLE))
    story.append(spacer(8))

    # Appointment
    story.append(Paragraph(
        f'<b>{s["principal"]}</b> hereby appoints <b>{s["agent_name"]}</b> '
        f'my true and lawful attorney in fact to act for me only with respect '
        f'to the following real property:', S_BODY))
    story.append(spacer(4))

    # Property exhibit
    story.append(Paragraph(
        f'<b>{s["special_property_limit"]}</b>', S_FILL))
    story.append(Paragraph(
        f'APN: {s["apn"]}', S_FILL))
    story.append(Paragraph(
        'See Exhibit "A" attached hereto and made a part hereof', S_BODY_SM))
    story.append(spacer(6))

    # Powers
    story.append(Paragraph(
        "In Principal's name, place and stead and only as to said real property, "
        "said attorney in fact is authorized:", S_BODY))
    story.append(spacer(2))

    powers_text = [
        "to demand, sue for, collect, and receive all money, debts, accounts, "
        "legacies, bequests, interests, dividends, annuities, and demands as are "
        "now or shall hereafter become due, payable, or belonging to principal, "
        "and to take all lawful means, for the recovery thereof and to compromise "
        "the same, and give discharges for the same;",

        "to buy, sell and encumber said land, make contracts of every kind relative "
        "to said land, any interest therein or the possession thereof, and to take "
        "possession and exercise control over the use thereof;",

        "to buy, sell, mortgage, hypothecate, assign or transfer personal property "
        "located on said land, choses in action and certificates or shares of capital "
        "stock and to transact every kind of business of whatever nature;",

        "to execute, acknowledge and deliver contracts of sale, escrow instructions, "
        "deeds, leases, including leases for minerals and hydrocarbon substances and "
        "assignments of leases, covenants, agreements and assignments of agreements, "
        "mortgages and assignments of mortgages, conveyances in trust to secure "
        "indebtedness or other obligations, and assign the beneficial interest "
        "thereunder, subordinations of liens or encumbrances, bills of lading, bills, "
        "bonds, notes, receipts, evidences of debts, releases and satisfactions of "
        "mortgages, requests to reconvey deeds of trust, partial or full, judgments, "
        "and other debts, and other instruments in writing of whatever kind and "
        "nature, all upon such terms and conditions as said attorney in fact shall "
        "approve.",
    ]
    for pt in powers_text:
        story.append(Paragraph(pt, S_BODY))
        story.append(spacer(2))

    # Grant clause
    story.append(Paragraph(
        "GIVING AND GRANTING to said attorney in fact full power and authority to do "
        "everything relative to any of the foregoing as fully as principal might or "
        "could do if personally present and I hereby ratify and approve everything "
        "that said attorney in fact lawfully does by authority hereof.", S_BODY_BOLD))
    story.append(spacer(10))

    # Execution
    story.append(Paragraph(
        f'Dated: <b>March 15, 2025</b>', S_BODY))
    story.append(spacer(12))
    story.append(Paragraph("_________________________________________", S_SIG))
    story.append(Paragraph(f'<b>{s["principal"]}</b>', S_BODY))
    story.append(spacer(6))

    # Notary
    story += notary_block(s, "March 15, 2025")

    return story


# ══════════════════════════════════════════════════════════════════════
# GRANT DEED  (exact structure from grant-deed.doc)
# ══════════════════════════════════════════════════════════════════════
def build_grant_deed(s):
    story = []
    story += recorder_header(s, s["grantee"], s["grantee_addr"], show_apn=True)

    # Title
    story.append(Paragraph("GRANT DEED", S_TITLE))
    story.append(spacer(4))

    # Transfer tax
    story.append(Paragraph("THE UNDERSIGNED GRANTOR(S) DECLARE(S):", S_BODY_BOLD))
    story.append(Paragraph(
        f'DOCUMENTARY TRANSFER TAX IS $<b>{s["transfer_tax"]}</b>', S_BODY))
    story.append(spacer(2))
    story.append(Paragraph(
        f'&nbsp;&nbsp; <b>X</b> &nbsp; Computed on full value of property conveyed, or',
        S_BODY))
    story.append(Paragraph(
        f'&nbsp;&nbsp; _____ Computed on full value less liens and encumbrances '
        f'remaining at time of sale.', S_BODY))
    story.append(spacer(2))
    story.append(Paragraph(
        f'&nbsp;&nbsp; _____ Unincorporated area &nbsp;&nbsp; '
        f'<b>X</b> &nbsp; City of <b>{s["city"]}</b>', S_BODY))
    story.append(spacer(8))

    # Granting clause
    story.append(Paragraph(
        f'For valuable consideration, receipt of which is hereby acknowledged,',
        S_BODY))
    story.append(spacer(2))
    story.append(Paragraph(
        f'<b>{s["principal"]}</b>', S_BODY))
    story.append(spacer(2))
    story.append(Paragraph(
        f'hereby GRANT(S) to', S_BODY))
    story.append(spacer(2))
    story.append(Paragraph(
        f'<b>{s["grantee"]}</b>', S_BODY))
    story.append(spacer(2))
    story.append(Paragraph(
        f'the real property situated in the County of <b>{s["county"]}</b>, '
        f'State of California, more particularly described as follows:', S_BODY))
    story.append(spacer(6))

    # Legal description
    story.append(Paragraph(
        f'<b>{s["deed_property"]}</b>', S_FILL))
    story.append(Paragraph(
        f'APN: {s["apn"]}', S_FILL))
    story.append(spacer(4))
    story.append(Paragraph(
        f'Lot 42 of Tract No. 9999, in the City of {s["city"]}, '
        f'County of {s["county"]}, State of California, as per map recorded in '
        f'Book 100, Pages 10 through 12 inclusive of Miscellaneous Maps, '
        f'in the Office of the County Recorder of said County.', S_BODY))
    story.append(spacer(10))

    # Signature
    story.append(Paragraph(
        f'Dated: <b>{s["deed_date"]}</b>', S_BODY))
    story.append(spacer(12))
    story.append(Paragraph("_________________________________________", S_SIG))
    story.append(Paragraph(f'<b>{s["deed_signature"]}</b>', S_BODY))
    story.append(spacer(2))
    story.append(Paragraph("_________________________________________", S_SIG))
    story.append(spacer(8))

    # Notary
    story += notary_block(s, s["deed_date"])

    # Mail tax statements footer
    story.append(spacer(12))
    story.append(hr())
    story.append(Paragraph(
        "MAIL TAX STATEMENTS AS DIRECTED ABOVE", S_LABEL))

    return story


# ══════════════════════════════════════════════════════════════════════
# Main
# ══════════════════════════════════════════════════════════════════════
def build_pdf(path, story):
    doc = SimpleDocTemplate(
        path,
        pagesize=letter,
        leftMargin=0.75 * inch,
        rightMargin=0.75 * inch,
        topMargin=0.5 * inch,
        bottomMargin=0.5 * inch,
    )
    doc.build(story)


def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    for s in SCENARIOS:
        sid = s["id"]
        tag = f"Scenario{sid}"

        # --- POA ---
        if s["poa_type"] == "statutory":
            poa_story = build_statutory_poa(s)
        else:
            poa_story = build_special_poa(s)

        poa_path = os.path.join(OUTPUT_DIR, f"{tag}_POA.pdf")
        build_pdf(poa_path, poa_story)
        print(f"  [+] {poa_path:<45} ({s['label']})")

        # --- Grant Deed ---
        deed_path = os.path.join(OUTPUT_DIR, f"{tag}_GrantDeed.pdf")
        build_pdf(deed_path, build_grant_deed(s))
        print(f"  [+] {deed_path:<45} ({s['label']})")

    print(f"\nDone — 12 PDFs written to ./{OUTPUT_DIR}/")
    print("\nScenario Summary:")
    print("-" * 70)
    for s in SCENARIOS:
        print(f"  Scenario {s['id']}: {s['label']}")
        if s['id'] == 1:
            print(f"    → Expected: PASS")
        elif s['id'] == 2:
            print(f"    → Trap: Line (A) NOT initialed — no real property authority")
        elif s['id'] == 3:
            print(f"    → Trap: POA limited to {s['special_property_limit']}")
            print(f"             Deed transfers {s['deed_property']}")
        elif s['id'] == 4:
            print(f"    → Trap: POA expired {s['expiration']}, deed dated {s['deed_date']}")
        elif s['id'] == 5:
            print(f"    → Trap: Springing clause — needs physician certification")
        elif s['id'] == 6:
            print(f"    → Trap: Signature says \"{s['deed_signature']}\" — missing attorney-in-fact")


if __name__ == "__main__":
    main()
