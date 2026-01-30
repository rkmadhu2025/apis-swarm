"""LLM Factory for supporting multiple providers (Google, OpenAI, Anthropic)."""
from typing import Optional
from langchain_core.language_models import BaseChatModel
from src.config import settings
from src.logger import logger


def create_llm() -> BaseChatModel:
    """
    Factory function to create the appropriate LLM based on LLM_PROVIDER setting.
    
    Returns:
        BaseChatModel instance (ChatGoogleGenerativeAI, ChatOpenAI, or ChatAnthropic)
    
    Raises:
        ValueError: If provider is not supported or API key is missing
    """
    provider = settings.llm_provider.lower()
    
    if provider == "google":
        return _create_google_llm()
    elif provider == "openai":
        return _create_openai_llm()
    elif provider == "anthropic":
        return _create_anthropic_llm()
    else:
        raise ValueError(f"Unsupported LLM provider: {provider}. Must be 'google', 'openai', or 'anthropic'")


def _create_google_llm() -> BaseChatModel:
    """Create Google Gemini LLM."""
    try:
        from langchain_google_genai import ChatGoogleGenerativeAI
    except ImportError:
        raise ImportError(
            "langchain-google-genai is not installed. "
            "Install it with: pip install langchain-google-genai"
        )
    
    if not settings.google_api_key:
        raise ValueError("GOOGLE_API_KEY must be set when using Google provider")
    
    # Default model mapping for Google
    model = settings.llm_model if settings.llm_model else "gemini-1.5-flash"
    
    logger.info(f"Initializing Google Gemini LLM with model: {model}")
    
    return ChatGoogleGenerativeAI(
        model=model,
        temperature=settings.llm_temperature,
        timeout=settings.llm_timeout,
        google_api_key=settings.google_api_key
    )


def _create_openai_llm() -> BaseChatModel:
    """Create OpenAI LLM."""
    try:
        from langchain_openai import ChatOpenAI
    except ImportError:
        raise ImportError(
            "langchain-openai is not installed. "
            "Install it with: pip install langchain-openai"
        )
    
    if not settings.openai_api_key:
        raise ValueError("OPENAI_API_KEY must be set when using OpenAI provider")
    
    # Default model mapping for OpenAI
    model = settings.llm_model if settings.llm_model else "gpt-4o-mini"
    
    logger.info(f"Initializing OpenAI LLM with model: {model}")
    
    return ChatOpenAI(
        model=model,
        temperature=settings.llm_temperature,
        timeout=settings.llm_timeout,
        api_key=settings.openai_api_key
    )


def _create_anthropic_llm() -> BaseChatModel:
    """Create Anthropic Claude LLM."""
    try:
        from langchain_anthropic import ChatAnthropic
    except ImportError:
        raise ImportError(
            "langchain-anthropic is not installed. "
            "Install it with: pip install langchain-anthropic"
        )
    
    if not settings.anthropic_api_key:
        raise ValueError("ANTHROPIC_API_KEY must be set when using Anthropic provider")
    
    # Default model mapping for Anthropic
    model = settings.llm_model if settings.llm_model else "claude-3-5-sonnet-20241022"
    
    logger.info(f"Initializing Anthropic Claude LLM with model: {model}")
    
    return ChatAnthropic(
        model=model,
        temperature=settings.llm_temperature,
        timeout=settings.llm_timeout,
        anthropic_api_key=settings.anthropic_api_key
    )
