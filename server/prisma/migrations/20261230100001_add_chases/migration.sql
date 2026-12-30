ALTER TABLE "orders"
    ADD COLUMN "chased_on" DATE,
    -- Only orders that wait on someone else can be chased.
    ADD CONSTRAINT "orders_chased_on_only_when_waiting" CHECK ("chased_on" IS NULL OR "stage" IN ('SUBMITTED', 'ON_HOLD'));

ALTER TABLE "order_history"
    DROP CONSTRAINT "history_stage_changed",
    DROP CONSTRAINT "history_type_matches_stages",
    DROP CONSTRAINT "history_reason_only_for_holds",
    -- A chase is the only change that leaves the order at the same stage.
    ADD CONSTRAINT "history_only_chase_keeps_stage" CHECK (("type" = 'CHASED') = ("from_stage" = "to_stage")),
    ADD CONSTRAINT "history_type_matches_stages" CHECK (
        CASE
            WHEN "type" = 'CHASED' THEN "from_stage" IN ('SUBMITTED', 'ON_HOLD')
            ELSE ("type" = 'HELD') = ("to_stage" = 'ON_HOLD') AND ("type" = 'RESUMED') = ("from_stage" = 'ON_HOLD')
        END
    ),
    ADD CONSTRAINT "history_reason_for_holds_and_chases" CHECK (
        CASE
            WHEN "type" IN ('HELD', 'CHASED') THEN "reason" IS NOT NULL AND btrim("reason") <> ''
            ELSE "reason" IS NULL
        END
    );
