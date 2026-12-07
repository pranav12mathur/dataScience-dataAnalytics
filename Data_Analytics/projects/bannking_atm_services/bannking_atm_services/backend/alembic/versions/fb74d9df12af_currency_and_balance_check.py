"""Add explicit loan currency and nonnegative account balance constraint.

Revision ID: fb74d9df12af
Revises: 958432565430
"""
from alembic import op
import sqlalchemy as sa

revision = "fb74d9df12af"
down_revision = "958432565430"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("loan_applications", sa.Column("currency", sa.String(length=3), nullable=False, server_default="INR"))
    with op.batch_alter_table("accounts") as batch_op:
        batch_op.create_check_constraint("ck_accounts_nonnegative_balance", "balance >= 0")


def downgrade() -> None:
    with op.batch_alter_table("accounts") as batch_op:
        batch_op.drop_constraint("ck_accounts_nonnegative_balance", type_="check")
    op.drop_column("loan_applications", "currency")
