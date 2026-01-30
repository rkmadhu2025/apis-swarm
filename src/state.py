from typing import Annotated, List, TypedDict, Optional
from langchain_core.messages import BaseMessage
import operator

class ExtractedIntelligence(TypedDict):
    bank_accounts: List[dict] # {"acc_no": str, "ifsc": str, "bank_name": str}
    upi_vpas: List[str]
    phishing_links: List[str]
    phone_numbers: List[str]

class SwarmState(TypedDict):
    # Standard LangGraph state
    messages: Annotated[List[BaseMessage], operator.add]
    
    # Custom SwarmGuard state
    scam_category: Optional[str]
    threat_level: str # High, Medium, Low
    assigned_persona: Optional[str]
    harvested_data: ExtractedIntelligence
    engagement_duration_mins: float
    is_terminal: bool
