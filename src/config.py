"""Configuration management for SwarmGuard AI."""
import os
from typing import Optional
from pydantic_settings import BaseSettings
from pydantic import Field, field_validator


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # API Keys - At least one provider must be configured
    google_api_key: Optional[str] = Field(None, env="GOOGLE_API_KEY", description="Google Gemini API key")
    openai_api_key: Optional[str] = Field(None, env="OPENAI_API_KEY", description="OpenAI API key")
    anthropic_api_key: Optional[str] = Field(None, env="ANTHROPIC_API_KEY", description="Anthropic Claude API key")
    webhook_secret: Optional[str] = Field(None, env="WEBHOOK_SECRET", description="Webhook authentication secret")
    
    # Server Configuration
    host: str = Field("0.0.0.0", env="HOST", description="Server host")
    port: int = Field(8000, env="PORT", description="Server port")
    debug: bool = Field(False, env="DEBUG", description="Debug mode")
    
    # LLM Configuration
    llm_provider: str = Field("google", env="LLM_PROVIDER", description="LLM provider: 'google', 'openai', or 'anthropic'")
    llm_model: str = Field("gemini-1.5-flash", env="LLM_MODEL", description="LLM model to use (provider-specific)")
    llm_temperature: float = Field(0.7, env="LLM_TEMPERATURE", description="LLM temperature")
    llm_timeout: int = Field(30, env="LLM_TIMEOUT", description="LLM request timeout in seconds")
    
    # Security
    max_request_size: int = Field(1048576, env="MAX_REQUEST_SIZE", description="Max request body size in bytes (1MB)")
    rate_limit_per_minute: int = Field(60, env="RATE_LIMIT_PER_MINUTE", description="Rate limit per minute")
    
    # Database (for future use)
    database_url: Optional[str] = Field(None, env="DATABASE_URL", description="Database connection URL")
    
    # Logging
    log_level: str = Field("INFO", env="LOG_LEVEL", description="Logging level")
    log_file: Optional[str] = Field(None, env="LOG_FILE", description="Log file path")
    
    # Branding (optional - your team/company name)
    team_name: str = Field("APIs-Swarm Team", env="TEAM_NAME", description="Your team or organization name (shown in dashboard and API)")
    
    @field_validator("llm_provider")
    @classmethod
    def validate_llm_provider(cls, v: str) -> str:
        valid_providers = ["google", "openai", "anthropic"]
        if v.lower() not in valid_providers:
            raise ValueError(f"LLM_PROVIDER must be one of {valid_providers}")
        return v.lower()
    
    def validate_api_keys(self) -> None:
        """Validate that at least one API key is set for the selected provider."""
        provider = self.llm_provider.lower()
        if provider == "google" and (not self.google_api_key or self.google_api_key == "your_gemini_api_key_here"):
            raise ValueError("GOOGLE_API_KEY must be set when LLM_PROVIDER=google")
        elif provider == "openai" and (not self.openai_api_key or self.openai_api_key == "your_openai_api_key_here"):
            raise ValueError("OPENAI_API_KEY must be set when LLM_PROVIDER=openai")
        elif provider == "anthropic" and (not self.anthropic_api_key or self.anthropic_api_key == "your_anthropic_api_key_here"):
            raise ValueError("ANTHROPIC_API_KEY must be set when LLM_PROVIDER=anthropic")
    
    @field_validator("log_level")
    @classmethod
    def validate_log_level(cls, v: str) -> str:
        valid_levels = ["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"]
        if v.upper() not in valid_levels:
            raise ValueError(f"LOG_LEVEL must be one of {valid_levels}")
        return v.upper()
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = False


# Global settings instance
settings = Settings()

# Validate API keys after initialization
try:
    settings.validate_api_keys()
except ValueError as e:
    import warnings
    warnings.warn(f"API key validation warning: {e}. Server may not function correctly.", UserWarning)
