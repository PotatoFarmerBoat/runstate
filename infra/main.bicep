@description('Azure region for all resources')
param location string = 'australiaeast'

@description('Function App name')
param functionAppName string = 'ucg-dev-functions'

@description('PostgreSQL connection string')
@secure()
param pgConnectionString string

@description('Slack webhook URL')
@secure()
param slackWebhookUrl string

@description('UniFi controller host')
param unifiHost string

@description('UniFi controller username')
param unifiUsername string

@description('UniFi controller password')
@secure()
param unifiPassword string

@description('UniFi site ID')
param unifiSite string = 'default'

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
        { name: 'UNIFI_HOST',                                  value: unifiHost }
        { name: 'UNIFI_USERNAME',                              value: unifiUsername }
        { name: 'UNIFI_PASSWORD',                              value: unifiPassword }
        { name: 'UNIFI_SITE',                                  value: unifiSite }
        { name: 'NODE_TLS_REJECT_UNAUTHORIZED',                value: '0' }
      ]
    }
  }
}

output functionAppName string = functionApp.name
output storageAccountName string = storageAccount.name
