@description('Azure region for all resources')
param location string = 'australiaeast'

@description('Function App name')
param functionAppName string = 'ucg-dev-functions'

@description('Container App name')
param containerAppName string = 'ucg-dev-dashboard'

@description('Container Apps environment name')
param containerAppsEnvName string = 'ucg-dev-env'

@description('Dashboard image tag — "placeholder" uses MCR hello-world on first deploy')
param dashboardImageTag string = 'placeholder'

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

var storageAccountName = 'ucg${uniqueString(resourceGroup().id)}'
var containerRegistryName = 'ucgacr${uniqueString(resourceGroup().id)}'

// First deploy uses MCR hello-world (no image in ACR yet); subsequent deploys use the real image
var dashboardImage = (dashboardImageTag == 'placeholder' || empty(dashboardImageTag))
  ? 'mcr.microsoft.com/azuredocs/containerapps-helloworld:latest'
  : '${containerRegistry.properties.loginServer}/${containerAppName}:${dashboardImageTag}'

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
        { name: 'AzureWebJobsStorage',                      value: storageConnectionString }
        { name: 'WEBSITE_CONTENTAZUREFILECONNECTIONSTRING',  value: storageConnectionString }
        { name: 'WEBSITE_CONTENTSHARE',                      value: toLower(functionAppName) }
        { name: 'FUNCTIONS_EXTENSION_VERSION',               value: '~4' }
        { name: 'FUNCTIONS_WORKER_RUNTIME',                  value: 'node' }
        { name: 'WEBSITE_NODE_DEFAULT_VERSION',              value: '~22' }
        { name: 'WEBSITE_RUN_FROM_PACKAGE',                  value: '1' }
        { name: 'AZURE_STORAGE_CONNECTION_STRING',           value: storageConnectionString }
        { name: 'PG_CONNECTION_STRING',                      value: pgConnectionString }
        { name: 'SLACK_WEBHOOK_URL',                         value: slackWebhookUrl }
        { name: 'CREDENTIAL_ENCRYPTION_KEY',                 value: credentialEncryptionKey }
        { name: 'NODE_TLS_REJECT_UNAUTHORIZED',              value: '0' }
      ]
    }
  }
}

resource containerRegistry 'Microsoft.ContainerRegistry/registries@2023-07-01' = {
  name: containerRegistryName
  location: location
  sku: { name: 'Basic' }
  properties: {
    adminUserEnabled: true
  }
}

resource containerAppsEnv 'Microsoft.App/managedEnvironments@2023-05-01' = {
  name: containerAppsEnvName
  location: location
  properties: {}
}

resource containerApp 'Microsoft.App/containerApps@2023-05-01' = {
  name: containerAppName
  location: location
  properties: {
    managedEnvironmentId: containerAppsEnv.id
    configuration: {
      ingress: {
        external: true
        targetPort: 3000
        transport: 'auto'
      }
      registries: [
        {
          server: containerRegistry.properties.loginServer
          username: containerRegistry.listCredentials().username
          passwordSecretRef: 'registry-password'
        }
      ]
      secrets: [
        { name: 'registry-password',        value: containerRegistry.listCredentials().passwords[0].value }
        { name: 'nextauth-secret',           value: nextauthSecret }
        { name: 'azure-ad-client-secret',    value: azureAdClientSecret }
        { name: 'database-url',             value: databaseUrl }
        { name: 'credential-encryption-key', value: credentialEncryptionKey }
        { name: 'storage-connection-string', value: storageConnectionString }
      ]
    }
    template: {
      containers: [
        {
          name: 'dashboard'
          image: dashboardImage
          resources: {
            cpu: json('0.25')
            memory: '0.5Gi'
          }
          env: [
            { name: 'NODE_ENV',                        value: 'production' }
            { name: 'PORT',                            value: '3000' }
            { name: 'HOSTNAME',                        value: '0.0.0.0' }
            { name: 'NODE_TLS_REJECT_UNAUTHORIZED',    value: '0' }
            { name: 'AZURE_AD_TENANT_ID',              value: azureAdTenantId }
            { name: 'AZURE_AD_CLIENT_ID',              value: azureAdClientId }
            { name: 'NEXTAUTH_URL',                    value: 'https://${containerAppName}.${containerAppsEnv.properties.defaultDomain}' }
            { name: 'NEXTAUTH_SECRET',                 secretRef: 'nextauth-secret' }
            { name: 'AZURE_AD_CLIENT_SECRET',          secretRef: 'azure-ad-client-secret' }
            { name: 'DATABASE_URL',                    secretRef: 'database-url' }
            { name: 'CREDENTIAL_ENCRYPTION_KEY',       secretRef: 'credential-encryption-key' }
            { name: 'AZURE_STORAGE_CONNECTION_STRING', secretRef: 'storage-connection-string' }
          ]
        }
      ]
      scale: {
        minReplicas: 0
        maxReplicas: 1
      }
    }
  }
}

output functionAppName string = functionApp.name
output storageAccountName string = storageAccount.name
output containerRegistryLoginServer string = containerRegistry.properties.loginServer
output containerRegistryName string = containerRegistry.name
output containerAppFqdn string = containerApp.properties.configuration.ingress.fqdn
output containerAppName string = containerApp.name
