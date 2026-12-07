from decimal import Decimal
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class AccountCreate(BaseModel):
    account_type: Literal["savings", "current", "salary"] = "savings"
    currency: str = Field(default="INR", pattern=r"^[A-Z]{3}$")


class AccountOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    account_number: str
    account_type: str
    currency: str
    balance: Decimal
    status: str


class MoneyOperation(BaseModel):
    amount: Decimal = Field(gt=0, max_digits=19, decimal_places=4)
    description: str | None = Field(default=None, max_length=255)


class TransferIn(MoneyOperation):
    from_account_id: str
    to_account_number: str = Field(min_length=8, max_length=20)


class TransactionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    reference: str
    transaction_type: str
    status: str
    amount: Decimal
    currency: str
    description: str | None
    created_at: datetime
