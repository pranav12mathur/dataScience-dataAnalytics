from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.session import get_db
from app.models import Account, Beneficiary, User
from app.models.entities import AccountStatus

router = APIRouter(prefix="/beneficiaries", tags=["beneficiaries"])


class BeneficiaryIn(BaseModel):
    account_number: str = Field(min_length=8, max_length=20)
    label: str = Field(min_length=1, max_length=80)


@router.get("")
def list_beneficiaries(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return list(db.scalars(select(Beneficiary).where(Beneficiary.owner_id == user.id).order_by(Beneficiary.created_at.desc())))


@router.post("", status_code=201)
def add_beneficiary(body: BeneficiaryIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    target = db.scalar(select(Account).where(Account.account_number == body.account_number, Account.status == AccountStatus.active))
    if not target:
        raise HTTPException(status_code=404, detail="Active recipient account not found")
    if db.scalar(select(Beneficiary.id).where(Beneficiary.owner_id == user.id, Beneficiary.account_number == body.account_number)):
        raise HTTPException(status_code=409, detail="Beneficiary already exists")
    item = Beneficiary(owner_id=user.id, account_number=body.account_number, label=body.label.strip())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{beneficiary_id}", status_code=204)
def remove_beneficiary(beneficiary_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    item = db.scalar(select(Beneficiary).where(Beneficiary.id == beneficiary_id, Beneficiary.owner_id == user.id))
    if not item:
        raise HTTPException(status_code=404, detail="Beneficiary not found")
    db.delete(item)
    db.commit()
