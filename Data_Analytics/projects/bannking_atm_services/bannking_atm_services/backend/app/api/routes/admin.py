from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.dependencies import require_admin
from app.database.session import get_db
from app.models import Account, AuditLog, Transaction, User
from app.models.entities import AccountStatus, UserRole
from app.models import LoanApplication

router = APIRouter(prefix="/admin", tags=["administration"], dependencies=[Depends(require_admin)])


@router.get("/overview")
def overview(db: Session = Depends(get_db)):
    volumes = db.execute(select(Transaction.currency, func.sum(Transaction.amount)).group_by(Transaction.currency)).all()
    return {
        "customers": db.scalar(select(func.count()).select_from(User).where(User.role == UserRole.customer)) or 0,
        "accounts": db.scalar(select(func.count()).select_from(Account)) or 0,
        "transactions": db.scalar(select(func.count()).select_from(Transaction)) or 0,
        "transaction_volume_by_currency": [{"currency": currency, "amount": str(amount)} for currency, amount in volumes],
    }


@router.get("/customers")
def customers(db: Session = Depends(get_db)):
    users = db.scalars(select(User).where(User.role == UserRole.customer).order_by(User.created_at.desc()).limit(200))
    return [{"id": item.id, "email": item.email, "full_name": item.full_name, "is_active": item.is_active, "created_at": item.created_at} for item in users]


@router.get("/accounts")
def accounts(db: Session = Depends(get_db)):
    rows = db.scalars(select(Account).order_by(Account.created_at.desc()).limit(500))
    return [{"id": item.id, "owner_id": item.owner_id, "account_number": item.account_number, "account_type": item.account_type.value, "currency": item.currency, "balance": item.balance, "status": item.status.value, "created_at": item.created_at} for item in rows]


@router.get("/loans")
def loans(db: Session = Depends(get_db)):
    return list(db.scalars(select(LoanApplication).order_by(LoanApplication.created_at.desc()).limit(200)))


@router.get("/transactions")
def transactions(db: Session = Depends(get_db)):
    return list(db.scalars(select(Transaction).order_by(Transaction.created_at.desc()).limit(200)))


@router.patch("/accounts/{account_id}/status")
def set_account_status(account_id: str, status: AccountStatus, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    account = db.get(Account, account_id)
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    account.status = status
    db.add(AuditLog(actor_id=admin.id, action=f"account_status_{status.value}", target_type="account", target_id=account.id, created_at=datetime.now(timezone.utc)))
    db.commit()
    return {"id": account.id, "status": account.status.value}
