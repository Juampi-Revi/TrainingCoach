UPDATE "User"
SET "assistantBeta" = true
WHERE lower(email) IN (
  'client@example.com',
  'alumno2@example.com',
  'alumno3@example.com',
  'alumno4@example.com',
  'alumno5@example.com'
);
