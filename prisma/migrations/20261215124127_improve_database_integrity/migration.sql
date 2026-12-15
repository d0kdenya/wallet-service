-- AlterTable
ALTER TABLE "transactions" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(18,2),
ALTER COLUMN "created_at" SET DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "accounts_user_id_idx" ON "accounts"("user_id");

-- CreateIndex
CREATE INDEX "transactions_account_from_status_idx" ON "transactions"("account_from", "status");

-- CreateIndex
CREATE INDEX "transactions_account_to_status_idx" ON "transactions"("account_to", "status");

-- CreateIndex
CREATE INDEX "transactions_parent_id_idx" ON "transactions"("parent_id");

-- CreateIndex
CREATE INDEX "users_name_idx" ON "users"("name");

-- Sync
SELECT setval(
    pg_get_serial_sequence('users', 'id'),
    COALESCE(MAX(id), 1),
    MAX(id) IS NOT NULL
)
FROM users;

SELECT setval(
    pg_get_serial_sequence('accounts', 'id'),
    COALESCE(MAX(id), 1),
    MAX(id) IS NOT NULL
)
FROM accounts;

SELECT setval(
    pg_get_serial_sequence('transactions', 'id'),
    COALESCE(MAX(id), 1),
    MAX(id) IS NOT NULL
)
FROM transactions;

-- Constraints
ALTER TABLE "transactions"
    ADD CONSTRAINT "transactions_amount_positive_check"
    CHECK ("amount" > 0 AND "amount" <> 'NaN'::numeric);

ALTER TABLE "transactions"
    ADD CONSTRAINT "transactions_account_required_check"
    CHECK (
        "account_from" IS NOT NULL
        OR "account_to" IS NOT NULL
    );

ALTER TABLE "transactions"
    ADD CONSTRAINT "transactions_distinct_accounts_check"
    CHECK (
        "account_from" IS NULL
        OR "account_to" IS NULL
        OR "account_from" <> "account_to"
    );