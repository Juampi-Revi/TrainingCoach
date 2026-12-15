-- Garmin webhooks look up the connection by Garmin user id
CREATE INDEX "HealthProviderConnection_provider_providerUserId_idx"
ON "HealthProviderConnection"("provider", "providerUserId");
