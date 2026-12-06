-- The submitter's contact was concatenated into the published "conditions"
-- column, so approving a form submission published a private phone or email.
-- Move the suffix into its own column.
--
-- Scoped to source = 'form': that is the only writer that ever appended the
-- marker, so a conditions value an editor typed by hand is never truncated.
ALTER TABLE "Offer" ADD COLUMN "contact" TEXT;

-- Split on the LAST " Contacto: " occurrence. Postgres has no lastIndexOf, so
-- find the marker by searching its reverse in the reversed string.
--
--   L = length(conditions), M = length(' Contacto: ') = 11
--   d = position of ' :otcatnoC ' in reverse(conditions)   (1-based)
--   marker occupies original positions  L-d-M+2 .. L-d+1
--
-- Every SET expression below reads the pre-update row, so the two assignments
-- cannot interact.
UPDATE "Offer"
SET
  "contact" = NULLIF(
    substring(
      "conditions"
      from length("conditions") - position(' :otcatnoC ' in reverse("conditions")) + 2
    ),
    ''
  ),
  "conditions" = rtrim(
    left(
      "conditions",
      length("conditions") - position(' :otcatnoC ' in reverse("conditions")) - 11 + 1
    )
  )
WHERE
  "source" = 'form'
  AND "conditions" LIKE '% Contacto: %';
