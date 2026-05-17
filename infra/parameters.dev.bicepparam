using './main.bicep'

param location = 'australiaeast'
param functionAppName = 'rs-dev-functions'

// Secrets (pgConnectionString, slackWebhookUrl, unifiHost, unifiUsername, unifiPassword)
// are passed via --parameters flags in CI or entered interactively for manual deploys.
// Never set them here.
