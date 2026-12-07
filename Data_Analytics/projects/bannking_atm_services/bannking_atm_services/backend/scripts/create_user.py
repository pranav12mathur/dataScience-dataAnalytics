from getpass import getpass

from sqlalchemy import select

from app.core.security import hash_password
from app.database.session import SessionLocal
from app.models import User
from app.models.entities import UserRole


def main() -> None:
    email = input("Email: ").strip().lower()
    full_name = input("Full name: ").strip()
    role_text = input("Role [customer/administrator] (customer): ").strip().lower() or "customer"
    if role_text not in {role.value for role in UserRole}:
        raise SystemExit("Role must be customer or administrator")
    password = getpass("Password (12+ characters): ")
    if len(password) < 12:
        raise SystemExit("Password must be at least 12 characters")
    if password != getpass("Confirm password: "):
        raise SystemExit("Passwords do not match")

    with SessionLocal() as db:
        if db.scalar(select(User.id).where(User.email == email)):
            raise SystemExit("A user with this email already exists")
        user = User(
            email=email,
            full_name=full_name,
            password_hash=hash_password(password),
            role=UserRole(role_text),
        )
        db.add(user)
        db.commit()
    print(f"Created {role_text} user: {email}")


if __name__ == "__main__":
    main()
