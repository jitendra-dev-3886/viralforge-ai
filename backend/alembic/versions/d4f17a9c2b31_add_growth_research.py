"""Store growth topic research and its source observation time."""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "d4f17a9c2b31"
down_revision: Union[str, None] = "c8a235f9e465"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    if not inspector.has_table("growth_research"):
        op.create_table(
            "growth_research",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
            sa.Column("project_id", sa.Integer(), sa.ForeignKey("projects.id", ondelete="SET NULL"), nullable=True),
            sa.Column("topic", sa.String(220), nullable=False),
            sa.Column("niche", sa.String(120), nullable=False),
            sa.Column("platform", sa.String(80), nullable=False),
            sa.Column("content_type", sa.String(80), nullable=False),
            sa.Column("language", sa.String(30), nullable=False, server_default="English"),
            sa.Column("source_title", sa.Text(), nullable=True),
            sa.Column("source_observed_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("research", sa.JSON(), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        )
    indexes = {index["name"] for index in sa.inspect(bind).get_indexes("growth_research")}
    for name, columns in (("ix_growth_research_user_id", ["user_id"]), ("ix_growth_research_project_id", ["project_id"]),
                          ("ix_growth_research_topic", ["topic"]), ("ix_growth_research_created_at", ["created_at"])):
        if name not in indexes:
            op.create_index(name, "growth_research", columns)


def downgrade() -> None:
    op.drop_index("ix_growth_research_created_at", table_name="growth_research")
    op.drop_index("ix_growth_research_topic", table_name="growth_research")
    op.drop_index("ix_growth_research_project_id", table_name="growth_research")
    op.drop_index("ix_growth_research_user_id", table_name="growth_research")
    op.drop_table("growth_research")
