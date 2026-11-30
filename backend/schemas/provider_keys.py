from pydantic import BaseModel, SecretStr, field_validator


class ProviderKeyRequest(BaseModel):
    api_key: SecretStr

    @field_validator("api_key")
    @classmethod
    def validate_key(cls, value: SecretStr) -> SecretStr:
        key = value.get_secret_value().strip()
        if len(key) < 8 or len(key) > 4096 or any(char.isspace() for char in key):
            raise ValueError("Enter a valid API key value.")
        return SecretStr(key)
