from decimal import Decimal

import pytest
from fastapi import HTTPException

from app.models import IdempotencyKey, Transaction
from app.services.ledger import post_operation


def post(db, user, source, amount, operation, key, recipient_number=None):
    return post_operation(db, user_id=user.id, source_id=source.id, amount=Decimal(amount), operation=operation, description="test", idempotency_key=key, recipient_number=recipient_number)


def test_deposit_transfer_and_withdrawal_use_decimal_ledger(ledger):
    db, user, _, source, target = ledger
    post(db, user, source, "100.2500", "deposit", "deposit-key-001")
    post(db, user, source, "30.1250", "transfer", "transfer-key-001", target.account_number)
    post(db, user, source, "10.1250", "withdrawal", "withdraw-key-001")
    db.refresh(source)
    db.refresh(target)
    assert source.balance == Decimal("60.0000")
    assert target.balance == Decimal("30.1250")
    assert db.query(Transaction).count() == 3


def test_idempotency_returns_original_and_rejects_changed_payload(ledger):
    db, user, _, source, _ = ledger
    kwargs = {"source": source, "amount": "5.00", "operation": "deposit", "key": "deposit-key-002"}
    first = post(db, user, **kwargs)
    second = post(db, user, **kwargs)
    assert second.id == first.id
    assert db.query(IdempotencyKey).count() == 1
    with pytest.raises(HTTPException) as error:
        post(db, user, source, "6.00", "deposit", "deposit-key-002")
    assert error.value.status_code == 409
    db.refresh(source)
    assert source.balance == Decimal("5.0000")


def test_insufficient_balance_and_invalid_precision_do_not_mutate(ledger):
    db, user, _, source, target = ledger
    with pytest.raises(HTTPException) as error:
        post(db, user, source, "0.00001", "deposit", "deposit-key-003")
    assert error.value.status_code == 422
    post(db, user, source, "10.00", "deposit", "deposit-key-004")
    with pytest.raises(HTTPException) as error:
        post(db, user, source, "11.00", "transfer", "transfer-key-004", target.account_number)
    assert error.value.status_code == 409
    db.refresh(source)
    db.refresh(target)
    assert source.balance == Decimal("10.0000")
    assert target.balance == Decimal("0.0000")
    assert db.query(Transaction).count() == 1


def test_unowned_source_and_cross_currency_transfer_are_rejected(ledger):
    db, user, other, source, target = ledger
    with pytest.raises(HTTPException) as error:
        post(db, other, source, "1.00", "deposit", "deposit-key-005")
    assert error.value.status_code == 404
    target.currency = "USD"
    db.commit()
    post(db, user, source, "10.00", "deposit", "deposit-key-006")
    with pytest.raises(HTTPException) as error:
        post(db, user, source, "1.00", "transfer", "transfer-key-006", target.account_number)
    assert error.value.status_code == 422
