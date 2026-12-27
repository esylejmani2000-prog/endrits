CREATE TABLE "contact_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"message" text NOT NULL,
	"sender" text NOT NULL,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "day_notes" (
	"day" date PRIMARY KEY NOT NULL,
	"win" text DEFAULT '' NOT NULL,
	"blocker" text DEFAULT '' NOT NULL,
	"focus" text DEFAULT '' NOT NULL,
	"dirty" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "finance_months" (
	"month_end" date PRIMARY KEY NOT NULL,
	"is_start" boolean DEFAULT false NOT NULL,
	"cash" double precision,
	"investments" double precision,
	"retirement" double precision,
	"other_assets" double precision,
	"debts" double precision,
	"baseline" double precision,
	"stretch" double precision,
	"income" double precision,
	"spending" double precision,
	"contributions" double precision,
	"savings_target" double precision,
	"notes" text DEFAULT '' NOT NULL,
	"dirty" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "goal_docs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"goal_id" uuid NOT NULL,
	"label" text NOT NULL,
	"url" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "goal_history" (
	"goal_id" uuid NOT NULL,
	"day" date NOT NULL,
	"actual" double precision NOT NULL,
	CONSTRAINT "goal_history_goal_id_day_pk" PRIMARY KEY("goal_id","day")
);
--> statement-breakpoint
CREATE TABLE "goals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"external_id" text,
	"year" integer NOT NULL,
	"quarter" integer NOT NULL,
	"pillar_id" uuid NOT NULL,
	"title" text NOT NULL,
	"target" double precision,
	"unit" text DEFAULT '' NOT NULL,
	"actual" double precision,
	"derived" boolean DEFAULT false NOT NULL,
	"major" boolean DEFAULT false NOT NULL,
	"deadline" date,
	"override" text,
	"next_action" text DEFAULT '' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"obstacles" text DEFAULT '' NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	"archived_at" timestamp with time zone,
	"dirty" boolean DEFAULT false NOT NULL,
	CONSTRAINT "goals_external_id_unique" UNIQUE("external_id")
);
--> statement-breakpoint
CREATE TABLE "habit_entries" (
	"habit_id" uuid NOT NULL,
	"day" date NOT NULL,
	"value" double precision,
	"dirty" boolean DEFAULT false NOT NULL,
	CONSTRAINT "habit_entries_habit_id_day_pk" PRIMARY KEY("habit_id","day")
);
--> statement-breakpoint
CREATE TABLE "habits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"unit" text DEFAULT '' NOT NULL,
	"max" double precision,
	"target" double precision DEFAULT 1 NOT NULL,
	"sheet_column" text,
	"gated" boolean DEFAULT false NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	"archived_at" timestamp with time zone,
	CONSTRAINT "habits_sheet_column_unique" UNIQUE("sheet_column")
);
--> statement-breakpoint
CREATE TABLE "journal" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"day" date NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"body" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pillars" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "pillars_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"subtitle" text DEFAULT '' NOT NULL,
	"stage" text NOT NULL,
	"priority" integer DEFAULT 2 NOT NULL,
	"amount" double precision,
	"target" double precision,
	"due" date,
	"url" text DEFAULT '' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"period_end" date NOT NULL,
	"accomplished" text DEFAULT '' NOT NULL,
	"held_back" text DEFAULT '' NOT NULL,
	"ahead_behind" text DEFAULT '' NOT NULL,
	"priorities" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"change" text DEFAULT '' NOT NULL,
	"metrics" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"dirty" boolean DEFAULT false NOT NULL,
	"saved_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "steps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"goal_id" uuid,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"due" date,
	"done_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sync_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"ok" boolean,
	"pulled" integer DEFAULT 0 NOT NULL,
	"pushed" integer DEFAULT 0 NOT NULL,
	"message" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "goal_docs" ADD CONSTRAINT "goal_docs_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goal_history" ADD CONSTRAINT "goal_history_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goals" ADD CONSTRAINT "goals_pillar_id_pillars_id_fk" FOREIGN KEY ("pillar_id") REFERENCES "public"."pillars"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "habit_entries" ADD CONSTRAINT "habit_entries_habit_id_habits_id_fk" FOREIGN KEY ("habit_id") REFERENCES "public"."habits"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "steps" ADD CONSTRAINT "steps_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "goals_period" ON "goals" USING btree ("year","quarter");--> statement-breakpoint
CREATE INDEX "entries_day" ON "habit_entries" USING btree ("day");--> statement-breakpoint
CREATE INDEX "records_kind" ON "records" USING btree ("kind");--> statement-breakpoint
CREATE UNIQUE INDEX "reviews_period" ON "reviews" USING btree ("kind","period_end");