"""Store compliance reports and media license provenance."""
from alembic import op
import sqlalchemy as sa

revision = "b81d47a20c31"
down_revision = ("f5d902c6b132", "d4f17a9c2b31")
branch_labels = None
depends_on = None

def upgrade():
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    media_cols = {c["name"] for c in inspector.get_columns("media")}
    for name, column in (("source_url", sa.String(1000)), ("asset_id", sa.String(255)), ("license_info", sa.Text()), ("license_status", sa.String(30)), ("usage_history", sa.JSON())):
        if name not in media_cols:
            op.add_column("media", sa.Column(name, column, nullable=(name != "license_status"), **({"server_default": "unknown"} if name == "license_status" else {})))

def downgrade():
    inspector = sa.inspect(op.get_bind())
    cols = {c["name"] for c in inspector.get_columns("media")}
    for name in ("usage_history", "license_status", "license_info", "asset_id", "source_url"):
        if name in cols:
            op.drop_column("media", name)
