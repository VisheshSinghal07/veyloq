-- More phone numbers beside the main one. Each says whether it is also on WhatsApp.
-- Shape: [{"number": "+91 98765 43210", "whatsapp": true}]
alter table public.profiles add column extra_numbers jsonb not null default '[]'
  check (jsonb_typeof(extra_numbers) = 'array' and jsonb_array_length(extra_numbers) <= 5);
alter table public.businesses add column extra_numbers jsonb not null default '[]'
  check (jsonb_typeof(extra_numbers) = 'array' and jsonb_array_length(extra_numbers) <= 5);
