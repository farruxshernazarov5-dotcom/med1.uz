ALTER TABLE public.diet_plans DROP CONSTRAINT IF EXISTS diet_plans_table_no_check;
ALTER TABLE public.diet_plans ADD CONSTRAINT diet_plans_table_no_check CHECK (table_no BETWEEN 0 AND 15);
ALTER TABLE public.diet_plans ADD COLUMN IF NOT EXISTS table_code text;
ALTER TABLE public.diet_plans ADD CONSTRAINT diet_plans_table_code_check CHECK (
  table_code IS NULL OR (
    table_code ~ '^(0[abv]?|1[ab]?|2|3|4[abv]?|5[ap]?|6|7[abvg]?|8[ao]?|9[ab]?|10[ais]?|11|12|13|14|15)$'
    AND substring(table_code from '^[0-9]+')::int = table_no
  )
);
ALTER TABLE public.click_health_consents DROP CONSTRAINT IF EXISTS click_health_consents_subject_check;
ALTER TABLE public.click_health_consents ADD CONSTRAINT click_health_consents_subject_check CHECK (subject = ANY (ARRAY['self'::text, 'child'::text, 'family'::text]));