CREATE EXTENSION IF NOT EXISTS pg_trgm;
--> statement-breakpoint
CREATE TABLE "account" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "account_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" bigint NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "session_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "verification_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "archival_instrument" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "archival_instrument_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"instrument_type" text NOT NULL,
	"version" text NOT NULL,
	"approved_on" date,
	"valid_from" date,
	"valid_to" date,
	"approval_reference" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ck_ai_instrument_type" CHECK ("archival_instrument"."instrument_type" IN ('CCD', 'TRD', 'TVD', 'OTHER')),
	CONSTRAINT "ck_ai_valid_range" CHECK ("archival_instrument"."valid_to" IS NULL OR "archival_instrument"."valid_from" IS NULL OR "archival_instrument"."valid_to" >= "archival_instrument"."valid_from")
);
--> statement-breakpoint
CREATE TABLE "dependency" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "dependency_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"code" text,
	"parent_id" bigint,
	"valid_from" date,
	"valid_to" date,
	"status" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ck_dependency_status" CHECK ("dependency"."status" IN ('CURRENT', 'HISTORICAL')),
	CONSTRAINT "ck_dependency_valid_range" CHECK ("dependency"."valid_to" IS NULL OR "dependency"."valid_from" IS NULL OR "dependency"."valid_to" >= "dependency"."valid_from")
);
--> statement-breakpoint
CREATE TABLE "instrument_entry" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "instrument_entry_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"instrument_id" bigint NOT NULL,
	"dependency_id" bigint NOT NULL,
	"code" text,
	"series" text NOT NULL,
	"subseries" text,
	"valid_from" date,
	"valid_to" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ck_ie_valid_range" CHECK ("instrument_entry"."valid_to" IS NULL OR "instrument_entry"."valid_from" IS NULL OR "instrument_entry"."valid_to" >= "instrument_entry"."valid_from")
);
--> statement-breakpoint
CREATE TABLE "physical_location" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "physical_location_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"location_type" text NOT NULL,
	"parent_id" bigint,
	"notes" text,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ck_pl_location_type" CHECK ("physical_location"."location_type" IN
        ('DEPOSIT', 'SHELF', 'LEVEL', 'BOX', 'FOLDER', 'OTHER')),
	CONSTRAINT "ck_pl_status" CHECK ("physical_location"."status" IN ('ACTIVE', 'INACTIVE', 'PENDING'))
);
--> statement-breakpoint
CREATE TABLE "unit_instrument_reference" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "unit_instrument_reference_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"unit_id" bigint NOT NULL,
	"entry_id" bigint NOT NULL,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"notes" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ck_uir_status" CHECK ("unit_instrument_reference"."status" IN ('CONFIRMED', 'PENDING'))
);
--> statement-breakpoint
CREATE TABLE "unit_location" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "unit_location_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"unit_id" bigint NOT NULL,
	"location_id" bigint NOT NULL,
	"start_date" date,
	"end_date" date,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ck_ul_status" CHECK ("unit_location"."status" IN ('CURRENT', 'HISTORICAL', 'PENDING')),
	CONSTRAINT "ck_ul_date_range" CHECK ("unit_location"."end_date" IS NULL OR "unit_location"."start_date" IS NULL OR "unit_location"."end_date" >= "unit_location"."start_date")
);
--> statement-breakpoint
CREATE TABLE "digital_file" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "digital_file_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"file_name" text NOT NULL,
	"format" text NOT NULL,
	"mime_type" text,
	"repository" text,
	"original_path" text,
	"external_ref" text,
	"size_bytes" bigint,
	"sha256" text,
	"location_status" text DEFAULT 'PENDING' NOT NULL,
	"digitized_on" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ck_df_repository" CHECK ("digital_file"."repository" IS NULL
        OR "digital_file"."repository" IN ('ONEDRIVE', 'LOCAL', 'OTHER')),
	CONSTRAINT "ck_df_location_status" CHECK ("digital_file"."location_status" IN
        ('LOCATED', 'INACCESSIBLE', 'NOT_FOUND', 'PENDING')),
	CONSTRAINT "ck_df_size_bytes" CHECK ("digital_file"."size_bytes" IS NULL OR "digital_file"."size_bytes" >= 0)
);
--> statement-breakpoint
CREATE TABLE "unit_file" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "unit_file_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"unit_id" bigint NOT NULL,
	"file_id" bigint NOT NULL,
	"sequence" integer,
	"initial_page" integer,
	"final_page" integer,
	"relation_status" text DEFAULT 'PENDING' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ck_uf_relation_status" CHECK ("unit_file"."relation_status" IN ('CONFIRMED', 'PENDING')),
	CONSTRAINT "ck_uf_initial_page" CHECK ("unit_file"."initial_page" IS NULL OR "unit_file"."initial_page" > 0),
	CONSTRAINT "ck_uf_final_page" CHECK ("unit_file"."final_page" IS NULL OR "unit_file"."initial_page" IS NULL
        OR "unit_file"."final_page" >= "unit_file"."initial_page")
);
--> statement-breakpoint
CREATE TABLE "documentary_unit" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "documentary_unit_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"title" text NOT NULL,
	"title_search" text NOT NULL,
	"description" text,
	"producing_dependency_id" bigint,
	"unit_kind" text DEFAULT 'PENDING' NOT NULL,
	"start_year" integer,
	"start_month" integer,
	"start_day" integer,
	"end_year" integer,
	"end_month" integer,
	"end_day" integer,
	"medium" text,
	"description_status" text DEFAULT 'PENDING' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ck_du_unit_kind" CHECK ("documentary_unit"."unit_kind" IN ('SIMPLE', 'COMPOUND', 'PENDING')),
	CONSTRAINT "ck_du_description_status" CHECK ("documentary_unit"."description_status" IN ('PENDING', 'PARTIAL', 'VERIFIED')),
	CONSTRAINT "ck_du_start_partial" CHECK ("documentary_unit"."start_month" IS NULL OR "documentary_unit"."start_year" IS NOT NULL),
	CONSTRAINT "ck_du_start_day_partial" CHECK ("documentary_unit"."start_day" IS NULL OR "documentary_unit"."start_month" IS NOT NULL),
	CONSTRAINT "ck_du_start_month_range" CHECK ("documentary_unit"."start_month" IS NULL OR "documentary_unit"."start_month" BETWEEN 1 AND 12),
	CONSTRAINT "ck_du_start_day_range" CHECK ("documentary_unit"."start_day" IS NULL OR "documentary_unit"."start_day" BETWEEN 1 AND 31),
	CONSTRAINT "ck_du_end_partial" CHECK ("documentary_unit"."end_month" IS NULL OR "documentary_unit"."end_year" IS NOT NULL),
	CONSTRAINT "ck_du_end_day_partial" CHECK ("documentary_unit"."end_day" IS NULL OR "documentary_unit"."end_month" IS NOT NULL),
	CONSTRAINT "ck_du_end_month_range" CHECK ("documentary_unit"."end_month" IS NULL OR "documentary_unit"."end_month" BETWEEN 1 AND 12),
	CONSTRAINT "ck_du_end_day_range" CHECK ("documentary_unit"."end_day" IS NULL OR "documentary_unit"."end_day" BETWEEN 1 AND 31),
	CONSTRAINT "ck_du_range_order" CHECK ("documentary_unit"."start_year" IS NULL OR "documentary_unit"."end_year" IS NULL
        OR "documentary_unit"."start_year" < "documentary_unit"."end_year"
        OR ("documentary_unit"."start_year" = "documentary_unit"."end_year"
          AND ("documentary_unit"."start_month" IS NULL OR "documentary_unit"."end_month" IS NULL
            OR "documentary_unit"."start_month" < "documentary_unit"."end_month"
            OR ("documentary_unit"."start_month" = "documentary_unit"."end_month"
              AND ("documentary_unit"."start_day" IS NULL OR "documentary_unit"."end_day" IS NULL
                OR "documentary_unit"."start_day" <= "documentary_unit"."end_day"))))),
	CONSTRAINT "ck_du_title_search" CHECK (length(btrim("documentary_unit"."title_search")) > 0)
);
--> statement-breakpoint
CREATE TABLE "documentary_type" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "documentary_type_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "documentary_type_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "person" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "person_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"full_name" text NOT NULL,
	"name_search" text NOT NULL,
	"id_type" text,
	"id_number" text,
	"identity_status" text DEFAULT 'PENDING' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ck_person_identity_status" CHECK ("person"."identity_status" IN ('PENDING', 'VERIFIED', 'AMBIGUOUS')),
	CONSTRAINT "ck_person_ident_pair" CHECK (("person"."id_type" IS NULL AND "person"."id_number" IS NULL)
        OR ("person"."id_type" IS NOT NULL AND "person"."id_number" IS NOT NULL)),
	CONSTRAINT "ck_person_verified_name" CHECK ("person"."identity_status" <> 'VERIFIED' OR length(btrim("person"."full_name")) > 0),
	CONSTRAINT "ck_person_name_search" CHECK (length(btrim("person"."name_search")) > 0)
);
--> statement-breakpoint
CREATE TABLE "person_document_reference" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "person_document_reference_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"unit_id" bigint NOT NULL,
	"person_id" bigint,
	"file_id" bigint,
	"page" integer,
	"folio" text,
	"name_as_written" text NOT NULL,
	"name_search" text NOT NULL,
	"identification_status" text DEFAULT 'PENDING' NOT NULL,
	"evidence" text,
	"notes" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ck_pdr_identification_status" CHECK ("person_document_reference"."identification_status" IN ('PENDING', 'MATCHED', 'VERIFIED')),
	CONSTRAINT "ck_pdr_identified_person" CHECK ("person_document_reference"."identification_status" NOT IN ('VERIFIED', 'MATCHED')
        OR "person_document_reference"."person_id" IS NOT NULL),
	CONSTRAINT "ck_pdr_page" CHECK ("person_document_reference"."page" IS NULL OR "person_document_reference"."page" > 0),
	CONSTRAINT "ck_pdr_name_search" CHECK (length(btrim("person_document_reference"."name_search")) > 0)
);
--> statement-breakpoint
CREATE TABLE "unit_documentary_type" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "unit_documentary_type_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"unit_id" bigint NOT NULL,
	"type_id" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_user" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "app_user_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"username" text,
	"status" text DEFAULT 'ACTIVE' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "app_user_email_unique" UNIQUE("email"),
	CONSTRAINT "app_user_username_unique" UNIQUE("username"),
	CONSTRAINT "ck_app_user_status" CHECK ("app_user"."status" IN ('ACTIVE', 'INACTIVE'))
);
--> statement-breakpoint
CREATE TABLE "audit_event" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "audit_event_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" bigint,
	"operation" text NOT NULL,
	"entity" text,
	"entity_id" bigint,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"detail" jsonb,
	"previous_values" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ck_audit_operation" CHECK ("audit_event"."operation" IN (
        'LOGIN_OK', 'LOGIN_FAILED', 'CREATE', 'UPDATE', 'DEACTIVATE',
        'VERIFY', 'ROLE_CHANGE', 'VIEW_PROTECTED', 'FILE_OPEN',
        'CONSULTATION_RESULT', 'SEED'
      ))
);
--> statement-breakpoint
CREATE TABLE "role" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "role_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "role_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "user_role" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "user_role_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" bigint NOT NULL,
	"role_id" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dependency" ADD CONSTRAINT "dependency_parent_id_dependency_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."dependency"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_entry" ADD CONSTRAINT "instrument_entry_instrument_id_archival_instrument_id_fk" FOREIGN KEY ("instrument_id") REFERENCES "public"."archival_instrument"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_entry" ADD CONSTRAINT "instrument_entry_dependency_id_dependency_id_fk" FOREIGN KEY ("dependency_id") REFERENCES "public"."dependency"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "physical_location" ADD CONSTRAINT "physical_location_parent_id_physical_location_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."physical_location"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unit_instrument_reference" ADD CONSTRAINT "unit_instrument_reference_unit_id_documentary_unit_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."documentary_unit"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unit_instrument_reference" ADD CONSTRAINT "unit_instrument_reference_entry_id_instrument_entry_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."instrument_entry"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unit_location" ADD CONSTRAINT "unit_location_unit_id_documentary_unit_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."documentary_unit"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unit_location" ADD CONSTRAINT "unit_location_location_id_physical_location_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."physical_location"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unit_file" ADD CONSTRAINT "unit_file_unit_id_documentary_unit_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."documentary_unit"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unit_file" ADD CONSTRAINT "unit_file_file_id_digital_file_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."digital_file"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documentary_unit" ADD CONSTRAINT "documentary_unit_producing_dependency_id_dependency_id_fk" FOREIGN KEY ("producing_dependency_id") REFERENCES "public"."dependency"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "person_document_reference" ADD CONSTRAINT "person_document_reference_unit_id_documentary_unit_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."documentary_unit"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "person_document_reference" ADD CONSTRAINT "person_document_reference_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "person_document_reference" ADD CONSTRAINT "person_document_reference_file_id_digital_file_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."digital_file"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unit_documentary_type" ADD CONSTRAINT "unit_documentary_type_unit_id_documentary_unit_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."documentary_unit"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unit_documentary_type" ADD CONSTRAINT "unit_documentary_type_type_id_documentary_type_id_fk" FOREIGN KEY ("type_id") REFERENCES "public"."documentary_type"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_event" ADD CONSTRAINT "audit_event_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_role" ADD CONSTRAINT "user_role_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_role" ADD CONSTRAINT "user_role_role_id_role_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."role"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ix_account_user_id" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "ix_session_user_id" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "ix_verification_identifier" ON "verification" USING btree ("identifier");--> statement-breakpoint
CREATE INDEX "ix_dependency_parent_id" ON "dependency" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "ix_ie_instrument_id" ON "instrument_entry" USING btree ("instrument_id");--> statement-breakpoint
CREATE INDEX "ix_ie_dependency_id" ON "instrument_entry" USING btree ("dependency_id");--> statement-breakpoint
CREATE INDEX "ix_pl_parent_id" ON "physical_location" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "ix_uir_unit_id" ON "unit_instrument_reference" USING btree ("unit_id");--> statement-breakpoint
CREATE INDEX "ix_uir_entry_id" ON "unit_instrument_reference" USING btree ("entry_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ux_unit_loc" ON "unit_location" USING btree ("unit_id","location_id") WHERE "unit_location"."end_date" IS NULL;--> statement-breakpoint
CREATE INDEX "ix_ul_unit_id" ON "unit_location" USING btree ("unit_id");--> statement-breakpoint
CREATE INDEX "ix_ul_location_id" ON "unit_location" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "ix_df_file_name" ON "digital_file" USING btree ("file_name");--> statement-breakpoint
CREATE UNIQUE INDEX "ux_unit_file" ON "unit_file" USING btree ("unit_id","file_id",COALESCE("initial_page", 0)) WHERE "unit_file"."is_active";--> statement-breakpoint
CREATE INDEX "ix_uf_unit_id" ON "unit_file" USING btree ("unit_id");--> statement-breakpoint
CREATE INDEX "ix_uf_file_id" ON "unit_file" USING btree ("file_id");--> statement-breakpoint
CREATE INDEX "ix_du_year_range" ON "documentary_unit" USING btree ("start_year","end_year");--> statement-breakpoint
CREATE INDEX "ix_du_title_search" ON "documentary_unit" USING btree ("title_search");--> statement-breakpoint
CREATE INDEX "ix_du_title_search_trgm" ON "documentary_unit" USING gin ("title_search" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "ix_du_producing_dependency_id" ON "documentary_unit" USING btree ("producing_dependency_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ux_person_ident" ON "person" USING btree ("id_type","id_number") WHERE "person"."identity_status" = 'VERIFIED' AND "person"."id_number" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "ix_person_name_search" ON "person" USING btree ("name_search");--> statement-breakpoint
CREATE INDEX "ix_person_name_search_trgm" ON "person" USING gin ("name_search" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "ix_pdr_name_search" ON "person_document_reference" USING btree ("name_search");--> statement-breakpoint
CREATE INDEX "ix_pdr_name_search_trgm" ON "person_document_reference" USING gin ("name_search" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "ix_pdr_person_id" ON "person_document_reference" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "ix_pdr_unit_id" ON "person_document_reference" USING btree ("unit_id");--> statement-breakpoint
CREATE INDEX "ix_pdr_file_id" ON "person_document_reference" USING btree ("file_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ux_unit_documentary_type" ON "unit_documentary_type" USING btree ("unit_id","type_id");--> statement-breakpoint
CREATE INDEX "ix_unit_documentary_type_type_id" ON "unit_documentary_type" USING btree ("type_id");--> statement-breakpoint
CREATE INDEX "ix_audit_occurred_at" ON "audit_event" USING btree ("occurred_at");--> statement-breakpoint
CREATE INDEX "ix_audit_operation" ON "audit_event" USING btree ("operation");--> statement-breakpoint
CREATE UNIQUE INDEX "ux_user_role" ON "user_role" USING btree ("user_id","role_id");--> statement-breakpoint
CREATE INDEX "ix_user_role_role_id" ON "user_role" USING btree ("role_id");