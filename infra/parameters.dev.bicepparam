using './main.bicep'

param location = 'australiaeast'
param functionAppName = 'ucg-dev-functions'
param unifiSite = 'default'

// Secrets (pgConnectionString, slackWebhookUrl, unifiHost, unifiUsername, unifiPassword)
// are passed via --parameters flags in CI or entered interactively for manual deploys.
// Never set them here.
