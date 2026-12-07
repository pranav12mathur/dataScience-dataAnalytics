import secrets

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.session import get_db
from app.models import Account, User
from app.models.entities import AccountStatus, AccountType
from app.schemas.banking import AccountCreate, AccountOut

router = APIRouter(prefix="/accounts", tags=["accounts"])


@router.get("", response_model=list[AccountOut])
def list_accounts(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return list(db.scalars(select(Account).where(Account.owner_id == user.id).order_by(Account.created_at.desc())))


@router.post("", response_model=AccountOut, status_code=201)
def create_account(body: AccountCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    for _ in range(5):
        number = "".join(str(secrets.randbelow(10)) for _ in range(14))
        if not db.scalar(select(Account.id).where(Account.account_number == number)):
            account = Account(owner_id=user.id, account_number=number, account_type=AccountType(body.account_type), currency=body.currency, status=AccountStatus.active)
            db.add(account)
            try:
                db.commit()
            except Exception:
                db.rollback()
                continue
            db.refresh(account)
            return account
    raise HTTPException(status_code=503, detail="Could not allocate a unique account number")


@router.get("/{account_id}", response_model=AccountOut)
def get_account(account_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    account = db.get(Account, account_id)
    if not account or (account.owner_id != user.id and user.role.value != "administrator"):
        raise HTTPException(status_code=404, detail="Account not found")
    return account
