import os
import base64
import json
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

# In production, load this from environment variable / secret manager
# 32 bytes = AES-256
ENCRYPTION_KEY = os.environ.get("HEALTH_ENCRYPTION_KEY", os.urandom(32).hex())
_key_bytes = bytes.fromhex(ENCRYPTION_KEY) if len(ENCRYPTION_KEY) == 64 else ENCRYPTION_KEY.encode()[:32].ljust(32, b'0')


def encrypt_data(data: dict) -> str:
    """Encrypt a dictionary to a base64 string using AES-256-GCM."""
    aesgcm = AESGCM(_key_bytes)
    nonce = os.urandom(12)  # 96-bit nonce for GCM
    plaintext = json.dumps(data).encode()
    ciphertext = aesgcm.encrypt(nonce, plaintext, None)
    # Combine nonce + ciphertext, encode to base64 for storage
    combined = nonce + ciphertext
    return base64.b64encode(combined).decode()


def decrypt_data(encrypted_str: str) -> dict:
    """Decrypt a base64 AES-256-GCM string back to a dictionary."""
    aesgcm = AESGCM(_key_bytes)
    combined = base64.b64decode(encrypted_str.encode())
    nonce = combined[:12]
    ciphertext = combined[12:]
    plaintext = aesgcm.decrypt(nonce, ciphertext, None)
    return json.loads(plaintext.decode())


def encrypt_field(value: str) -> str:
    """Encrypt a single string field."""
    return encrypt_data({"v": value})


def decrypt_field(encrypted_str: str) -> str:
    """Decrypt a single string field."""
    return decrypt_data(encrypted_str)["v"]
