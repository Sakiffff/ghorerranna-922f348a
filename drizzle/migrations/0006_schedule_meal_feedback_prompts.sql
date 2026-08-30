select cron.unschedule('meal-feedback-every-minute') where exists (select 1 from cron.job where jobname = 'meal-feedback-every-minute');

select cron.schedule(
  'meal-feedback-every-minute',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://project--679ecce9-a616-46c9-8e2b-ac76f00611dc.lovable.app/api/public/hooks/meal-feedback',
    headers := '{"Content-Type":"application/json","apikey":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxlaHBrdHprY3JuY2l2cHhldnhuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc1NjI1MzYsImV4cCI6MjA5MzEzODUzNn0.TK5MLOe-1yGaUj_w4zZgOfybAI2EsvhxcKevbKzkmX8"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);
