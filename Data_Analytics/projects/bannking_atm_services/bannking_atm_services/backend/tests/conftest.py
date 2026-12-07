import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database.base import Base
from app.models import Account, User
from app.models.entities import AccountType, UserRole


@pytest.fixture
def ledger():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    Session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    db = Session()
    user = User(email="jane@example.com", full_name="Jane Customer", password_hash="test-hash", role=UserRole.customer)
    recipient = User(email="alex@example.com", full_name="Alex Customer", password_hash="test-hash", role=UserRole.customer)
    db.add_all([user, recipient])
    db.flush()
    source = Account(owner_id=user.id, account_number="10000000000001", account_type=AccountType.savings, currency="INR", balance=0)
    target = Account(owner_id=recipient.id, account_number="10000000000002", account_type=AccountType.current, currency="INR", balance=0)
    db.add_all([source, target])
    db.commit()
    yield db, user, recipient, source, target
    db.close()
    Base.metadata.drop_all(engine)
    engine.dispose()
