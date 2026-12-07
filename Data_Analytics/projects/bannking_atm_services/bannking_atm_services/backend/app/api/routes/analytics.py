from collections import defaultdict
from datetime import datetime, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.session import get_db
from app.models import Account, Transaction, User
from app.models.entities import TransactionStatus

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/overview")
def overview(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    accounts = list(db.scalars(select(Account).where(Account.owner_id == user.id)))
    balances: dict[str, Decimal] = defaultdict(lambda: Decimal("0"))
    for account in accounts:
        balances[account.currency] += account.balance
    account_ids = [account.id for account in accounts]
    txs = list(db.scalars(select(Transaction).where(Transaction.status == TransactionStatus.completed, or_(Transaction.from_account_id.in_(account_ids), Transaction.to_account_id.in_(account_ids))).order_by(Transaction.created_at.desc()).limit(5000))) if account_ids else []
    now = datetime.now(timezone.utc)
    start_month = now.month - 5
    start_year = now.year
    while start_month <= 0:
        start_month += 12
        start_year -= 1
    months = []
    y, m = start_year, start_month
    for _ in range(6):
        months.append({"month": f"{y:04d}-{m:02d}", "income": Decimal("0"), "expenses": Decimal("0")})
        m += 1
        if m == 13:
            m = 1
            y += 1
    month_map = {item["month"]: item for item in months}
    account_id_set = set(account_ids)
    for tx in txs:
        bucket = month_map.get(tx.created_at.strftime("%Y-%m"))
        if not bucket or tx.currency != "INR":
            continue
        amount = tx.amount
        inbound = tx.to_account_id in account_id_set
        outbound = tx.from_account_id in account_id_set
        if tx.transaction_type.value == "deposit" and inbound:
            bucket["income"] += amount
        elif tx.transaction_type.value == "withdrawal" and outbound:
            bucket["expenses"] += amount
        elif tx.transaction_type.value == "transfer":
            if inbound:
                bucket["income"] += amount
            if outbound:
                bucket["expenses"] += amount
    current = month_map[now.strftime("%Y-%m")]
    return {"balances_by_currency": {key: f"{value:.4f}" for key, value in balances.items()}, "monthly_income": f"{current['income']:.4f}", "monthly_expenses": f"{current['expenses']:.4f}", "currency": "INR", "monthly_activity": [{key: (f"{value:.4f}" if key in {"income", "expenses"} else value) for key, value in item.items()} for item in months]}
