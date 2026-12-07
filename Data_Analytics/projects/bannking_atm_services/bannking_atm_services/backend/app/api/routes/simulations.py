import secrets
from datetime import datetime, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from io import StringIO
import csv
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, require_admin
from app.database.session import get_db
from app.models import Account, AuditLog, Card, LoanApplication, Notification, User

router = APIRouter(tags=["simulated products"])


class LoanIn(BaseModel):
    amount: Decimal = Field(gt=0, max_digits=19, decimal_places=2)
    purpose: str = Field(min_length=3, max_length=255)


@router.get("/loans")
def list_loans(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return list(db.scalars(select(LoanApplication).where(LoanApplication.user_id == user.id).order_by(LoanApplication.created_at.desc())))


@router.post("/loans", status_code=201)
def apply_loan(body: LoanIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    application = LoanApplication(user_id=user.id, amount=body.amount, purpose=body.purpose.strip(), status="pending")
    db.add(application)
    db.commit()
    db.refresh(application)
    return application


@router.get("/cards")
def list_cards(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ids = select(Account.id).where(Account.owner_id == user.id)
    return list(db.scalars(select(Card).where(Card.account_id.in_(ids)).order_by(Card.created_at.desc())))


@router.post("/cards/{account_id}", status_code=201)
def create_card(account_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    account = db.get(Account, account_id)
    if not account or account.owner_id != user.id:
        raise HTTPException(status_code=404, detail="Account not found")
    card = Card(account_id=account.id, last_four=f"{secrets.randbelow(10000):04d}", status="active")
    db.add(card)
    db.commit()
    db.refresh(card)
    return card


@router.get("/notifications")
def list_notifications(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return list(db.scalars(select(Notification).where(Notification.user_id == user.id).order_by(Notification.created_at.desc()).limit(100)))


@router.patch("/notifications/{notification_id}/read")
def read_notification(notification_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    notification = db.scalar(select(Notification).where(Notification.id == notification_id, Notification.user_id == user.id))
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    notification.is_read = True
    db.commit()
    return {"id": notification.id, "is_read": True}


@router.get("/accounts/{account_id}/statement")
def statement(account_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    account = db.get(Account, account_id)
    if not account or account.owner_id != user.id:
        raise HTTPException(status_code=404, detail="Account not found")
    from app.models import Transaction
    from sqlalchemy import or_
    entries = list(db.scalars(select(Transaction).where(or_(Transaction.from_account_id == account_id, Transaction.to_account_id == account_id)).order_by(Transaction.created_at)))
    return {"account_number": account.account_number, "currency": account.currency, "balance": account.balance, "transactions": entries, "generated_at": datetime.now(timezone.utc)}


@router.get("/accounts/{account_id}/statement.csv")
def statement_csv(account_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    account = db.get(Account, account_id)
    if not account or account.owner_id != user.id:
        raise HTTPException(status_code=404, detail="Account not found")
    from app.models import Transaction
    entries = db.scalars(select(Transaction).where((Transaction.from_account_id == account.id) | (Transaction.to_account_id == account.id)).order_by(Transaction.created_at))
    output = StringIO()
    writer = csv.writer(output)
    writer.writerow(["reference", "date_utc", "type", "amount", "currency", "status", "description"])
    for tx in entries:
        writer.writerow([tx.reference, tx.created_at.isoformat(), tx.transaction_type.value, str(tx.amount), tx.currency, tx.status.value, tx.description or ""])
    output.seek(0)
    return StreamingResponse(iter([output.getvalue()]), media_type="text/csv", headers={"Content-Disposition": f"attachment; filename=statement-{account.account_number}.csv"})


@router.post("/admin/loans/{application_id}/review")
def review_loan(application_id: str, decision: str, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    if decision not in {"approved", "rejected"}:
        raise HTTPException(status_code=422, detail="Decision must be approved or rejected")
    item = db.get(LoanApplication, application_id)
    if not item or item.status != "pending":
        raise HTTPException(status_code=404, detail="Pending application not found")
    item.status = decision
    item.reviewed_at = datetime.now(timezone.utc)
    db.add(AuditLog(actor_id=admin.id, action=f"loan_{decision}", target_type="loan_application", target_id=item.id))
    db.commit()
    return {"id": item.id, "status": item.status, "simulated": True}
