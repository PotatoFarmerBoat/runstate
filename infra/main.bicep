@description('Azure region for all resources')
param location string = 'australiaeast'

@description('Function App name')
param functionAppName string = 'ucg-dev-functions'

@description('Static Web App name')
param staticWebAppName string = 'ucg-dev-dashboard'

@description('PostgreSQL connection string (Functions)')
@secure()
param pgConnectionString string

@description('Slack webhook URL')
@secure()
param slackWebhookUrl string

@description('AES-256-GCM key for encrypting controller credentials (64 hex chars)')
@secure()
param credentialEncryptionKey string

@description('NextAuth secret (random 32-byte hex string)')
@secure()
param nextauthSecret string

@description('Entra External ID tenant ID')
param azureAdTenantId string

@description('Entra External ID client ID')
param azureAdClientId string

@description('Entra External ID client secret')
@secure()
param azureAdClientSecret string

@description('Neon PostgreSQL connection string (design partner phase)')
@secure()
param databaseUrl string

// Globally unique, deterministic storage account name derived from resource group
var storageAccountName = 'ucg${uniqueString(resourceGroup().id)}'

resource storageAccount 'Microsoft.Storage/storageAccounts@2023-01-01' = {
  name: storageAccountName
  location: location
  sku: { name: 'Standard_LRS' }
  kind: 'StorageV2'
  properties: {
    accessTier: 'Hot'
    supportsHttpsTrafficOnly: true
    minimumTlsVersion: 'TLS1_2'
  }
}

var storageConnectionString = 'DefaultEndpointsProtocol=https;AccountName=${storageAccount.name};EndpointSuffix=${environment().suffixes.storage};AccountKey=${storageAccount.listKeys().keys[0].value}'

resource appServicePlan 'Microsoft.Web/serverfarms@2023-01-01' = {
  name: '${functionAppName}-plan'
  location: location
  sku: {
    name: 'Y1'
    tier: 'Dynamic'
  }
  kind: 'linux'
  properties: { reserved: true }
}

resource functionApp 'Microsoft.Web/sites@2023-01-01' = {
  name: functionAppName
  location: location
  kind: 'functionapp,linux'
  properties: {
    serverFarmId: appServicePlan.id
    httpsOnly: true
    siteConfig: {
      linuxFxVersion: 'Node|22'
      appSettings: [
        { name: 'AzureWebJobsStorage',                        value: storageConnectionString }
        { name: 'WEBSITE_CONTENTAZUREFILECONNECTIONSTRING',    value: storageConnectionString }
        { name: 'WEBSITE_CONTENTSHARE',                        value: toLower(functionAppName) }
        { name: 'FUNCTIONS_EXTENSION_VERSION',                 value: '~4' }
        { name: 'FUNCTIONS_WORKER_RUNTIME',                    value: 'node' }
        { name: 'WEBSITE_NODE_DEFAULT_VERSION',                value: '~22' }
        { name: 'WEBSITE_RUN_FROM_PACKAGE',                    value: '1' }
        { name: 'AZURE_STORAGE_CONNECTION_STRING',             value: storageConnectionString }
        { name: 'PG_CONNECTION_STRING',                        value: pgConnectionString }
        { name: 'SLACK_WEBHOOK_URL',                           value: slackWebhookUrl }
        { name: 'CREDENTIAL_ENCRYPTION_KEY',                   value: credentialEncryptionKey }
        { name: 'NODE_TLS_REJECT_UNAUTHORIZED',                value: '0' }
      ]
    }
  }
}

// SWA does not support australiaeast — eastasia is the closest supported region
resource staticWebApp 'Microsoft.Web/staticSites@2023-01-01' = {
  name: staticWebAppName
  location: 'eastasia'
  sku: {
    name: 'Free'
    tier: 'Free'
  }
  properties: {}
}

resource staticWebAppSettings 'Microsoft.Web/staticSites/config@2023-01-01' = {
  parent: staticWebApp
  name: 'appsettings'
  properties: {
    NEXTAUTH_URL: 'https://${staticWebApp.properties.defaultHostname}'
    NEXTAUTH_SECRET: nextauthSecret
    AZURE_AD_TENANT_ID: azureAdTenantId
    AZURE_AD_CLIENT_ID: azureAdClientId
    AZURE_AD_CLIENT_SECRET: azureAdClientSecret
    DATABASE_URL: databaseUrl
    CREDENTIAL_ENCRYPTION_KEY: credentialEncryptionKey
    AZURE_STORAGE_CONNECTION_STRING: storageConnectionString
    NODE_TLS_REJECT_UNAUTHORIZED: '0'
  }
}

output functionAppName string = functionApp.name
output storageAccountName string = storageAccount.name
output staticWebAppHostname string = staticWebApp.properties.defaultHostname
output staticWebAppName string = staticWebApp.name
