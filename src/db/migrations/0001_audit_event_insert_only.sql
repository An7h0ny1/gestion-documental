CREATE OR REPLACE FUNCTION prevent_audit_event_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'audit_event es de solo insercion: operacion % no permitida', TG_OP
    USING ERRCODE = '42501';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER trg_audit_event_no_update_delete
BEFORE UPDATE OR DELETE ON audit_event
FOR EACH STATEMENT
EXECUTE FUNCTION prevent_audit_event_mutation();
--> statement-breakpoint
CREATE TRIGGER trg_audit_event_no_truncate
BEFORE TRUNCATE ON audit_event
FOR EACH STATEMENT
EXECUTE FUNCTION prevent_audit_event_mutation();
