import json
import re

def extract_upi_vpa(text: str):
    """Regex to find UPI IDs."""
    pattern = r'[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}'
    return re.findall(pattern, text)

def extract_bank_details(text: str):
    """Regex to find Bank Account Numbers and IFSC."""
    acc_pattern = r'\b\d{9,18}\b'
    ifsc_pattern = r'[A-Z]{4}0[A-Z0-9]{6}'
    accounts = re.findall(acc_pattern, text)
    ifscs = re.findall(ifsc_pattern, text)
    return [{"acc_no": a, "ifsc": i} for a, i in zip(accounts, ifscs)]

def extract_links(text: str):
    """Regex to find URLs."""
    pattern = r'https?://[^\s<>"]+|www\.[^\s<>"]+'
    return re.findall(pattern, text)

def match_scam_patterns(text: str):
    """Simple RAG/Similarity check against known scam patterns."""
    try:
        with open("src/scam_patterns.json", "r") as f:
            patterns = json.load(f)
    except FileNotFoundError:
        return None

    text_lower = text.lower()
    for entry in patterns:
        for p in entry["patterns"]:
            if p in text_lower:
                return entry
    return None

def log_intelligence_locally(data: dict):
    """Mocks an MCP tool by logging extracted intel to a local file."""
    with open("extracted_intel.json", "a") as f:
        json.dump(data, f)
        f.write("\n")
    return "Intelligence logged successfully."

def verify_link_risk(url: str):
    """Mocks an MCP tool to check for phishing links."""
    # In production, check against blacklists
    return {"url": url, "risk": "High", "reason": "DGA domain detected"}
