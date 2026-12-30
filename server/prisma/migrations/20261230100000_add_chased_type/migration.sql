-- On its own, because PostgreSQL cannot use a new enum value in the transaction that adds it.
ALTER TYPE "ChangeType" ADD VALUE 'CHASED';
