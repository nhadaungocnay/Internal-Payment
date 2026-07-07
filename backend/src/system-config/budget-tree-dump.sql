PRAGMA foreign_keys=OFF;
BEGIN TRANSACTION;
CREATE TABLE IF NOT EXISTS "BudgetApprovalTree" ("id" varchar PRIMARY KEY NOT NULL, "BudgetID" varchar(36) NOT NULL, "ApprovalTreeID" varchar(36) NOT NULL, "Active" boolean NOT NULL DEFAULT (1), "CreatedAt" datetime NOT NULL DEFAULT (datetime('now')), "UpdatedAt" datetime NOT NULL DEFAULT (datetime('now')));
INSERT INTO BudgetApprovalTree VALUES('b0038062-be7a-492e-a1ec-f103ba5edb6e','b0000000-0000-0000-0000-000000000001','tree0000-0000-0000-0000-000000000001',1,'2026-07-06 09:24:12','2026-07-06 09:24:12');
COMMIT;
