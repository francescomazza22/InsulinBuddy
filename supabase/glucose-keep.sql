-- 2.114.0: the app keeps glucose on the device and asks only for readings ADDED since its last look
-- (js/glucose-history-cache.js: inserted_at >= cursor). This index answers that question without scanning
-- the whole window. Applied to the live project on 6 Dec 2026 (migration glucose_readings_inserted_at_index).
create index if not exists glucose_readings_user_inserted_idx on public.glucose_readings (user_id, inserted_at);
