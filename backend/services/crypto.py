import os

from cryptography.exceptions import InvalidKey
from cryptography.hazmat.primitives.kdf.argon2 import Argon2id


class PasswordService:
    MEMORY_COST = 64 * 1024  # 64 MiB, expressed in KiB
    ITERATIONS = 3
    LANES = 4
    HASH_LENGTH = 32
    SALT_LENGTH = 16

    @classmethod
    def hash_password(cls, password: str) -> str:
        kdf = Argon2id(
            salt=os.urandom(cls.SALT_LENGTH),
            length=cls.HASH_LENGTH,
            iterations=cls.ITERATIONS,
            lanes=cls.LANES,
            memory_cost=cls.MEMORY_COST,
        )

        return kdf.derive_phc_encoded(password.encode("utf-8"))

    @staticmethod
    def verify_password(password: str, password_hash: str) -> bool:
        try:
            Argon2id.verify_phc_encoded(
                password.encode("utf-8"),
                password_hash,
            )
            return True
        except InvalidKey:
            return False

        except Exception as error:
            print(f"Unknown error while verifying user password: {error}")
            return False
