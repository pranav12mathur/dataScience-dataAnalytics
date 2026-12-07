import hashlib
import json
from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Account, IdempotencyKey, Notification, Transaction
from app.models.entities import AccountStatus, TransactionType


def post_operation(db: Session, *, user_id: str, source_id: str, amount: Decimal, operation: str, description: str | None, idempotency_key: str, recipient_number: str | None = None) -> Transaction:
    if not amount.is_finite() or amount <= 0 or amount.as_tuple().exponent < -4 or amount.adjusted() > 14:
        raise HTTPException(status_code=422, detail="Amount must be positive and support at most four decimal places")
    payload = {"source_id": source_id, "amount": str(amount), "operation": operation, "description": description, "recipient_number": recipient_number}
    digest = hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()
    previous = db.scalar(select(IdempotencyKey).where(IdempotencyKey.user_id == user_id, IdempotencyKey.key == idempotency_key).with_for_update())
    if previous:
        if previous.request_hash != digest:
            raise HTTPException(status_code=409, detail="Idempotency key was already used for a different request")
        if previous.response_transaction_id:
            return db.get(Transaction, previous.response_transaction_id)
        raise HTTPException(status_code=409, detail="Matching operation is still processing")

    source = db.get(Account, source_id)
    if not source or source.owner_id != user_id:
        raise HTTPException(status_code=404, detail="Source account not found")
    recipient = None
    if operation == "transfer":
        recipient = db.scalar(select(Account).where(Account.account_number == recipient_number))
        if not recipient or recipient.id == source.id:
            raise HTTPException(status_code=404, detail="Recipient account not found")
    accounts = sorted([source] + ([recipient] if recipient else []), key=lambda account: account.id)
    locked = {a.id: a for a in db.scalars(select(Account).where(Account.id.in_([a.id for a in accounts])).order_by(Account.id).with_for_update().execution_options(populate_existing=True))}
    source = locked[source.id]
    recipient = locked[recipient.id] if recipient else None
    if source.status != AccountStatus.active or (recipient and recipient.status != AccountStatus.active):
        raise HTTPException(status_code=409, detail="All involved accounts must be active")
    if recipient and recipient.currency != source.currency:
        raise HTTPException(status_code=422, detail="Cross-currency transfers are not supported")
    if operation in ("transfer", "withdrawal") and source.balance < amount:
        raise HTTPException(status_code=409, detail="Insufficient available balance")
    key = IdempotencyKey(user_id=user_id, key=idempotency_key, request_hash=digest)
    db.add(key)
    if operation in ("transfer", "withdrawal"):
        source.balance -= amount
    if operation in ("transfer", "deposit"):
        if recipient:
            recipient.balance += amount
        else:
            source.balance += amount
    transaction = Transaction(
        from_account_id=source.id if operation != "deposit" else None,
        to_account_id=recipient.id if recipient else (source.id if operation == "deposit" else None),
        transaction_type=TransactionType(operation), amount=amount, currency=source.currency, description=description,
    )
    db.add(transaction)
    db.flush()
    key.response_transaction_id = transaction.id
    owner_ids = {source.owner_id}
    if recipient:
        owner_ids.add(recipient.owner_id)
    db.add_all([Notification(user_id=owner_id, title="Transaction recorded", message=f"A simulated {operation} of {amount} {source.currency} was recorded.") for owner_id in owner_ids])
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raced = db.scalar(select(IdempotencyKey).where(IdempotencyKey.user_id == user_id, IdempotencyKey.key == idempotency_key))
        if raced and raced.request_hash == digest and raced.response_transaction_id:
            return db.get(Transaction, raced.response_transaction_id)
        raise HTTPException(status_code=409, detail="Duplicate or conflicting operation key")
    db.refresh(transaction)
    return transaction
