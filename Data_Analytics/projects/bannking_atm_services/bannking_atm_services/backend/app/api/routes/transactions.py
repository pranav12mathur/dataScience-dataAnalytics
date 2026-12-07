import secrets
import csv
from io import StringIO

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.session import get_db
from app.models import Account, Transaction, User
from app.schemas.banking import MoneyOperation, TransactionOut, TransferIn
from app.services.ledger import post_operation

router = APIRouter(tags=["transactions"])


@router.post("/transfers", response_model=TransactionOut, status_code=201)
def transfer(body: TransferIn, idempotency_key: str = Header(min_length=8, max_length=100, alias="Idempotency-Key"), db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return post_operation(db, user_id=user.id, source_id=body.from_account_id, amount=body.amount, operation="transfer", description=body.description, idempotency_key=idempotency_key, recipient_number=body.to_account_number)


@router.post("/accounts/{account_id}/deposits", response_model=TransactionOut, status_code=201)
def deposit(account_id: str, body: MoneyOperation, idempotency_key: str = Header(min_length=8, max_length=100, alias="Idempotency-Key"), db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return post_operation(db, user_id=user.id, source_id=account_id, amount=body.amount, operation="deposit", description=body.description or "Simulated deposit", idempotency_key=idempotency_key)


@router.post("/accounts/{account_id}/withdrawals", response_model=TransactionOut, status_code=201)
def withdrawal(account_id: str, body: MoneyOperation, idempotency_key: str = Header(min_length=8, max_length=100, alias="Idempotency-Key"), db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return post_operation(db, user_id=user.id, source_id=account_id, amount=body.amount, operation="withdrawal", description=body.description or "Simulated withdrawal", idempotency_key=idempotency_key)


@router.get("/transactions", response_model=list[TransactionOut])
def history(limit: int = Query(50, ge=1, le=100), offset: int = Query(0, ge=0), db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    account_ids = select(Account.id).where(Account.owner_id == user.id)
    query = select(Transaction).where(or_(Transaction.from_account_id.in_(account_ids), Transaction.to_account_id.in_(account_ids))).order_by(Transaction.created_at.desc()).limit(limit).offset(offset)
    return list(db.scalars(query))


@router.get("/transactions/export.csv")
def export_csv(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    account_ids = select(Account.id).where(Account.owner_id == user.id)
    rows = db.scalars(select(Transaction).where(or_(Transaction.from_account_id.in_(account_ids), Transaction.to_account_id.in_(account_ids))).order_by(Transaction.created_at.desc()).limit(10000))
    stream = StringIO()
    writer = csv.writer(stream)
    writer.writerow(["transaction_id", "reference", "date_utc", "type", "amount", "currency", "status", "description"])
    for row in rows:
        writer.writerow([row.id, row.reference, row.created_at.isoformat(), row.transaction_type.value, str(row.amount), row.currency, row.status.value, row.description or ""])
    stream.seek(0)
    return StreamingResponse(iter([stream.getvalue()]), media_type="text/csv", headers={"Content-Disposition": "attachment; filename=transactions.csv"})


@router.get("/transactions/{transaction_id}/receipt")
def receipt(transaction_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    transaction = db.get(Transaction, transaction_id)
    if not transaction or not db.scalar(select(Account.id).where(Account.owner_id == user.id, Account.id.in_([transaction.from_account_id, transaction.to_account_id]))):
        raise HTTPException(status_code=404, detail="Transaction not found")
    content = "\n".join(["NORTHSTAR BANK — SIMULATED TRANSACTION RECEIPT", "This receipt records simulated activity only; no funds were moved.", f"Reference: {transaction.reference}", f"Type: {transaction.transaction_type.value}", f"Amount: {transaction.amount} {transaction.currency}", f"Status: {transaction.status.value}", f"Date (UTC): {transaction.created_at.isoformat()}", f"Description: {transaction.description or '—'}"])
    return StreamingResponse(iter([content]), media_type="text/plain", headers={"Content-Disposition": f"attachment; filename=receipt-{transaction.reference}.txt"})
