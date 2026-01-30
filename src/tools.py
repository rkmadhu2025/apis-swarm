import json
import re
from src.logger import logger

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
    
    # Return found items. Pairing them unreliable without NLP/Context, 
    # so we return them as potential candidates.
    details = []
    
    # If counts match, we might assume pairing, but it's risky.
    # We will list them separately or try to pair if they are close in text?
    # For now, let's return a best-effort list
    
    # Simple strategy: Just list unique findings
    for acc in accounts:
        details.append({"acc_no": acc, "ifsc": "Unknown"})
    
    # If we have IFSCs, we can try to associate them or just list them
    # For a robust solution, we'd use a localized scan. 
    # Here, we will just return the raw extractions roughly structured.
    
    # Update: If we have equal number, assume pairs (simplistic)
    if len(accounts) == len(ifscs) and len(accounts) > 0:
        return [{"acc_no": a, "ifsc": i} for a, i in zip(accounts, ifscs)]
        
    return details

def extract_links(text: str):
    """Regex to find URLs."""
    pattern = r'https?://[^\s<>"]+|www\.[^\s<>"]+'
    return re.findall(pattern, text)

def match_scam_patterns(text: str):
    """Simple RAG/Similarity check against known scam patterns."""
    try:
        # Use absolute path or relative to search path
        # Assuming run from root
        from pathlib import Path
        # Resolve relative to this file
        pattern_file = Path(__file__).parent / "scam_patterns.json"
        if not pattern_file.exists():
            logger.warning(f"Pattern file not found at {pattern_file}")
            return None
            
        with open(pattern_file, "r") as f:
            patterns = json.load(f)
    except Exception as e:
        logger.error("Failed to load scam patterns", exc_info=True)
        return None

    text_lower = text.lower()
    for entry in patterns:
        for p in entry["patterns"]:
            if p in text_lower:
                return entry
    return None

def log_intelligence_locally(data: dict):
    """Log structured intelligence."""
    logger.info(f"INTEL_HARVESTED: {json.dumps(data)}")

def verify_link_risk(url: str):
    """
    Check for phishing links.
    In production, integrate with Google Safe Browsing API or VirusTotal.
    """
    # Mock implementation
    # TODO: Integrate VirusTotal API
    return {"url": url, "risk": "High", "reason": "DGA domain detected (Mock)"}
