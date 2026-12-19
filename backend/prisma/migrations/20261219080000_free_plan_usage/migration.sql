BEGIN;
ALTER TABLE "users" ADD COLUMN "plan" TEXT NOT NULL DEFAULT 'FREE';

CREATE TABLE "daily_usage" (
    "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "day" DATE NOT NULL,
    "feature" TEXT NOT NULL,
    "consumed" INTEGER NOT NULL DEFAULT 0 CHECK ("consumed" >= 0),
    PRIMARY KEY ("userId", "day", "feature")
);

CREATE TABLE "usage_reservations" (
    "requestId" TEXT NOT NULL,
    "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "day" DATE NOT NULL,
    "feature" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    PRIMARY KEY ("requestId", "feature")
);
CREATE INDEX "usage_reservations_userId_day_expiresAt_idx"
ON "usage_reservations"("userId", "day", "expiresAt");
COMMIT;
