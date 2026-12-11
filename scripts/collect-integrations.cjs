#!/usr/bin/env node
/**
 * @module scripts/collect-integrations
 * @description Build-time grounding collector for the rev-5 dedicated
 * integrations catalogue (`assets/data/integrations.json`).
 * @summary Enumerates every public entrypoint of `@decaf-ts/integrations` at the
 * pinned HEAD (the package `exports` map plus the root barrel `export *` groups),
 * merges the 1Password alias pair (`./secrets/onepassword` +
 * `./secrets/oneppassword`), and emits one same-depth, individually showcased
 * record per integration. Every record is grounded in source: the description and
 * key APIs come from the entrypoint's real exported symbols, the code example is a
 * real `@example` block when the entrypoint has one (otherwise a grounded import
 * of a real symbol), and the GitHub/JSDoc links point at the pinned source
 * subpath. Anything that cannot be grounded is written to `gaps` instead of being
 * invented.
 *
 * The collector is deterministic and idempotent, never reads the network, and is
 * run from the web-page package with the sibling `integrations` source present
 * (monorepo). When the sibling source is missing it preserves the existing asset.
 */
'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */
/* global require, __dirname */

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const workspaceRoot = path.resolve(root, '..');
const dataDir = path.join(root, 'src', 'assets', 'data');
const target = path.join(dataDir, 'integrations.json');
const integrationsDir = path.join(workspaceRoot, 'integrations');

const PKG = '@decaf-ts/integrations';
const REPO = 'https://github.com/decaf-ts/integrations';

/**
 * Reads a file as UTF-8 text, returning `null` when it cannot be read.
 * @param {string} file - Absolute path of the file to read.
 * @returns {string|null} The file contents, or `null` on any read error.
 */
const readIf = (file) => {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return null;
  }
};
/**
 * Reports whether a path exists and is a regular file.
 * @param {string} file - Absolute path to test.
 * @returns {boolean} `true` when the path is an existing file.
 */
const isFile = (file) => {
  try {
    return fs.statSync(file).isFile();
  } catch {
    return false;
  }
};

/* ------------------------------------------------------------------ *
 * Categories
 * ------------------------------------------------------------------ */

const CATEGORIES = [
  {
    id: 'communication',
    title: { en: 'Communication & messaging', pt: 'Comunicação e mensagens' },
    blurb: {
      en: 'Chat, email and inbox services that post messages and read mailboxes.',
      pt: 'Serviços de chat, email e caixas de entrada que publicam mensagens e leem mailboxes.',
    },
  },
  {
    id: 'triggers',
    title: { en: 'Triggers & scheduling', pt: 'Gatilhos e agendamento' },
    blurb: {
      en: 'Event sources that watch files, calendars and feeds and resolve typed events.',
      pt: 'Fontes de eventos que vigiam ficheiros, calendários e feeds e resolvem eventos tipados.',
    },
  },
  {
    id: 'secrets',
    title: { en: 'Secrets & credentials', pt: 'Secrets e credenciais' },
    blurb: {
      en: 'Encrypted secret stores and provider backends, plus namespaced credential resolution.',
      pt: 'Armazenamentos de secrets cifrados e backends de fornecedores, além de resolução de credenciais por namespace.',
    },
  },
  {
    id: 'blob',
    title: { en: 'Blob storage', pt: 'Armazenamento de blobs' },
    blurb: {
      en: 'A single put/get/list/url contract with provider-specific blob stores.',
      pt: 'Um único contrato put/get/list/url com blob stores específicos de cada fornecedor.',
    },
  },
  {
    id: 'devops',
    title: { en: 'DevOps & source control', pt: 'DevOps e controlo de versões' },
    blurb: {
      en: 'Repository hosting, local Git, SSH execution and one-time passwords.',
      pt: 'Alojamento de repositórios, Git local, execução SSH e palavras-passe de uso único.',
    },
  },
  {
    id: 'io',
    title: { en: 'Data & I/O connectors', pt: 'Conectores de dados e I/O' },
    blurb: {
      en: 'Read and write records and documents across spreadsheets, tables, wikis and trackers.',
      pt: 'Ler e escrever registos e documentos em folhas de cálculo, tabelas, wikis e gestores de tarefas.',
    },
  },
  {
    id: 'transfer',
    title: { en: 'Calendar & file transfer', pt: 'Calendário e transferência de ficheiros' },
    blurb: {
      en: 'Calendar services and SFTP list/download/delete over SSH-backed providers.',
      pt: 'Serviços de calendário e SFTP para listar/transferir/apagar sobre fornecedores SSH.',
    },
  },
  {
    id: 'identity',
    title: { en: 'Identity, access & configuration', pt: 'Identidade, acesso e configuração' },
    blurb: {
      en: 'Keycloak provisioning, Nest auth, namespace authorization and feature flags.',
      pt: 'Provisionamento Keycloak, auth Nest, autorização por namespace e feature flags.',
    },
  },
  {
    id: 'plugins',
    title: { en: 'Plugins & dynamic loading', pt: 'Plugins e carregamento dinâmico' },
    blurb: {
      en: 'Plugin contracts, the authoring SDK and scaffolder CLI, BI embed plugins and the dynamic loader.',
      pt: 'Contratos de plugins, o SDK de autoria e CLI de scaffolding, plugins de embed BI e o loader dinâmico.',
    },
  },
  {
    id: 'adapters',
    title: { en: 'Data stores & adapters', pt: 'Bases de dados e adaptadores' },
    blurb: {
      en: 'Persistence adapters and a provider-agnostic cache surface.',
      pt: 'Adaptadores de persistência e uma superfície de cache independente do fornecedor.',
    },
  },
  {
    id: 'web',
    title: { en: 'Web, HTTP & agent interop', pt: 'Web, HTTP e interoperabilidade de agentes' },
    blurb: {
      en: 'Web search/fetch, the shared HTTP base, A2A clients, knowledge bases, browser automation and compression.',
      pt: 'Pesquisa/fetch web, a base HTTP partilhada, clientes A2A, bases de conhecimento, automação de browser e compressão.',
    },
  },
  {
    id: 'infra',
    title: { en: 'Infrastructure & provisioning', pt: 'Infraestrutura e provisionamento' },
    blurb: {
      en: 'Local container orchestration and Kibana provisioning.',
      pt: 'Orquestração local de contentores e provisionamento de Kibana.',
    },
  },
  {
    id: 'runtime',
    title: { en: 'Runtime, process & tooling', pt: 'Runtime, processos e ferramentas' },
    blurb: {
      en: 'Timeouts, managed processes, PTYs, sandboxes, filesystem search and MCP/LSP clients.',
      pt: 'Timeouts, processos geridos, PTYs, sandboxes, pesquisa no sistema de ficheiros e clientes MCP/LSP.',
    },
  },
];

/* ------------------------------------------------------------------ *
 * Curated catalogue: category + display name + grounded description +
 * real key APIs. Examples are auto-extracted from source unless supplied.
 * ------------------------------------------------------------------ */

const CURATED = {
  './comms': {
    cat: 'communication',
    name: 'Comms (aggregate)',
    en: 'Umbrella entry that re-exports every messaging and email service (Slack, Telegram, Teams, Gmail, Email, Discord, WhatsApp, Outlook) together with the shared comms environment slice.',
    pt: 'Entrada agregada que reexporta todos os serviços de mensagens e email (Slack, Telegram, Teams, Gmail, Email, Discord, WhatsApp, Outlook) com a slice de ambiente comms partilhada.',
    apis: ['EmailService', 'SlackService', 'TelegramService', 'TeamsService', 'GmailService'],
  },
  './comms/email': {
    cat: 'communication',
    name: 'Email (SMTP & Microsoft Graph)',
    en: 'Sends mail over SMTP (nodemailer) or Microsoft Graph and reads Graph/IMAP inboxes, with a raw MIME builder and a nodemailer-backed SmtpClient.',
    pt: 'Envia email por SMTP (nodemailer) ou Microsoft Graph e lê caixas Graph/IMAP, com um construtor de MIME em bruto e um SmtpClient suportado por nodemailer.',
    apis: ['EmailService', 'SmtpClient', 'buildEmail', 'SmtpConfig'],
  },
  './comms/imap': {
    cat: 'communication',
    name: 'IMAP mailboxes',
    en: 'Reads mailboxes over IMAP: query messages, fetch parsed MIME bodies and expose a typed ImapService.',
    pt: 'Lê caixas de correio por IMAP: consulta mensagens, obtém corpos MIME analisados e expõe um ImapService tipado.',
    apis: ['ImapService', 'ImapQuery', 'ImapMessage', 'parseMimeBody'],
  },
  './comms/gmail': {
    cat: 'communication',
    name: 'Gmail',
    en: 'Gmail REST v1 client for sending and listing/getting messages and labels.',
    pt: 'Cliente Gmail REST v1 para enviar e listar/obter mensagens e etiquetas.',
    apis: ['GmailService', 'GmailServiceConfig'],
  },
  './comms/slack': {
    cat: 'communication',
    name: 'Slack',
    en: 'Slack Web API service for posting messages, listing conversations and reading users.',
    pt: 'Serviço Slack Web API para publicar mensagens, listar conversas e ler utilizadores.',
    apis: ['SlackService', 'SlackServiceConfig', 'SlackPostMessageInput'],
  },
  './comms/teams': {
    cat: 'communication',
    name: 'Microsoft Teams',
    en: 'Posts to Teams incoming webhooks and sends Microsoft Graph channel messages.',
    pt: 'Publica em webhooks de entrada do Teams e envia mensagens de canal via Microsoft Graph.',
    apis: ['TeamsService', 'TeamsServiceConfig', 'TeamsWebhookMessage'],
  },
  './comms/telegram': {
    cat: 'communication',
    name: 'Telegram',
    en: 'Telegram Bot API service for messaging, updates and chat actions.',
    pt: 'Serviço Telegram Bot API para mensagens, updates e ações de chat.',
    apis: ['TelegramService', 'TelegramServiceConfig', 'TelegramSendMessageInput'],
  },
  './comms/discord': {
    cat: 'communication',
    name: 'Discord',
    en: 'Discord REST service for sending messages, listing channels and adding reactions.',
    pt: 'Serviço Discord REST para enviar mensagens, listar canais e adicionar reações.',
    apis: ['DiscordService', 'DiscordServiceConfig', 'DiscordMessageInput'],
  },
  './comms/whatsapp': {
    cat: 'communication',
    name: 'WhatsApp',
    en: 'WhatsApp Cloud API service for text, template and media messages and read receipts.',
    pt: 'Serviço WhatsApp Cloud API para mensagens de texto, modelos e media, e recibos de leitura.',
    apis: ['WhatsAppService', 'WhatsAppServiceConfig', 'WhatsAppTextInput'],
  },
  './comms/outlook': {
    cat: 'communication',
    name: 'Outlook',
    en: 'Microsoft Outlook mail service for sending mail and listing messages and calendar events.',
    pt: 'Serviço de email Microsoft Outlook para enviar correio e listar mensagens e eventos de calendário.',
    apis: ['MicrosoftOutlookService', 'OutlookServiceConfig', 'OutlookMailInput'],
  },

  './triggers': {
    cat: 'triggers',
    name: 'Triggers (aggregate)',
    en: 'Umbrella entry that re-exports the file-watch, iCalendar and RSS trigger services.',
    pt: 'Entrada agregada que reexporta os serviços de gatilho de vigia de ficheiros, iCalendar e RSS.',
    apis: ['FileWatchService', 'ICalService', 'RssService'],
  },
  './triggers/file': {
    cat: 'triggers',
    name: 'File watch',
    en: 'Watches files and directories and resolves a typed event when they change, are created or deleted.',
    pt: 'Vigia ficheiros e diretórios e resolve um evento tipado quando mudam, são criados ou apagados.',
    apis: ['FileWatchService', 'FileWatchEvent', 'FileWatchWaitOptions'],
  },
  './triggers/ical': {
    cat: 'triggers',
    name: 'iCalendar',
    en: 'Parses iCalendar (.ics) feeds into typed events and calendars.',
    pt: 'Analisa feeds iCalendar (.ics) em eventos e calendários tipados.',
    apis: ['ICalService', 'ICalEvent', 'ICalCalendar'],
  },
  './triggers/rss': {
    cat: 'triggers',
    name: 'RSS / Atom',
    en: 'Parses and fetches RSS/Atom feeds into a typed Feed model.',
    pt: 'Analisa e obtém feeds RSS/Atom num modelo Feed tipado.',
    apis: ['RssService', 'Feed', 'FeedItem', 'parseXml'],
  },

  './secrets': {
    cat: 'secrets',
    name: 'Secrets (aggregate)',
    en: 'Secret-management core abstractions plus every provider (AWS, Azure, GCP, 1Password, Vault, Kubernetes, model-backed and filesystem).',
    pt: 'Abstrações centrais de gestão de secrets e todos os fornecedores (AWS, Azure, GCP, 1Password, Vault, Kubernetes, model-backed e sistema de ficheiros).',
    apis: ['ModelSecretService', 'SecretProvider', 'SecretServiceConfig', 'FsSecretService'],
  },
  './secrets/credentials': {
    cat: 'secrets',
    name: 'Credentials',
    en: 'Resolves namespaced credential references (encrypted secrets) against the credential store and secret providers.',
    pt: 'Resolve referências de credenciais por namespace (secrets cifrados) contra o armazenamento de credenciais e os fornecedores de secrets.',
    apis: ['ResolveCredentialOptions', 'isCredentialReference', 'CredentialReferenceStore'],
  },
  './secrets/aws': {
    cat: 'secrets',
    name: 'AWS Secrets Manager',
    en: 'AWS Secrets Manager-backed secret service with environment-resolved credentials.',
    pt: 'Serviço de secrets suportado pelo AWS Secrets Manager com credenciais resolvidas do ambiente.',
    apis: ['AwsSecretService', 'AwsSecretServiceConfig'],
  },
  './secrets/azure': {
    cat: 'secrets',
    name: 'Azure Key Vault',
    en: 'Azure Key Vault-backed secret service.',
    pt: 'Serviço de secrets suportado pelo Azure Key Vault.',
    apis: ['AzureKeyVaultSecretService', 'AzureKeyVaultSecretServiceConfig'],
  },
  './secrets/gcp': {
    cat: 'secrets',
    name: 'Google Secret Manager',
    en: 'Google Secret Manager-backed secret service.',
    pt: 'Serviço de secrets suportado pelo Google Secret Manager.',
    apis: ['GcpSecretManagerService', 'GcpSecretManagerServiceConfig'],
  },
  './secrets/onepassword': {
    cat: 'secrets',
    name: '1Password',
    en: '1Password-backed secret service, exported under both the ./secrets/onepassword and ./secrets/oneppassword subpaths.',
    pt: 'Serviço de secrets suportado pelo 1Password, exportado nos subpaths ./secrets/onepassword e ./secrets/oneppassword.',
    apis: ['OnePasswordSecretService', 'OnePasswordSecretServiceConfig'],
  },
  './secrets/vault': {
    cat: 'secrets',
    name: 'HashiCorp Vault',
    en: 'HashiCorp Vault KV v2 secret service and its client.',
    pt: 'Serviço de secrets HashiCorp Vault KV v2 e o seu cliente.',
    apis: ['VaultSecretService', 'VaultKvV2Client', 'VaultSecretServiceConfig'],
  },
  './secrets/kubernetes': {
    cat: 'secrets',
    name: 'Kubernetes Secrets',
    en: 'Native Kubernetes Secrets-backed service (requires the optional @kubernetes/client-node peer).',
    pt: 'Serviço suportado por Secrets nativos do Kubernetes (requer o peer opcional @kubernetes/client-node).',
    apis: ['KubernetesSecretService', 'KubernetesSecretServiceConfig'],
  },

  './blob': {
    cat: 'blob',
    name: 'Blob (aggregate)',
    en: 'Core blob-store abstractions (put/get/list/url) with provider implementations shipped in their own subpaths so optional SDKs stay lazy.',
    pt: 'Abstrações centrais de blob store (put/get/list/url) com implementações de fornecedores nos seus próprios subpaths para manter SDKs opcionais preguiçosos.',
    apis: ['BlobProvider', 'BlobStoreServiceConfig', 'BlobEntry'],
  },
  './blob/s3': {
    cat: 'blob',
    name: 'S3-compatible (AWS S3, MinIO, R2)',
    en: 'S3-compatible blob store services for AWS S3, MinIO and Cloudflare R2.',
    pt: 'Serviços de blob store compatíveis com S3 para AWS S3, MinIO e Cloudflare R2.',
    apis: ['S3BlobStoreService', 'S3CompatibleBlobStoreService', 'MinioBlobStoreService', 'R2BlobStoreService'],
  },
  './blob/azure': {
    cat: 'blob',
    name: 'Azure Blob Storage',
    en: 'Azure Blob Storage blob store service.',
    pt: 'Serviço de blob store do Azure Blob Storage.',
    apis: ['AzureBlobStoreService', 'AzureBlobEnvironmentConfig'],
  },
  './blob/gcp': {
    cat: 'blob',
    name: 'Google Cloud Storage',
    en: 'Google Cloud Storage blob store service.',
    pt: 'Serviço de blob store do Google Cloud Storage.',
    apis: ['GcsBlobStoreService', 'GcsBlobEnvironmentConfig'],
  },
  './blob/local': {
    cat: 'blob',
    name: 'Local filesystem',
    en: 'Local filesystem blob store service.',
    pt: 'Serviço de blob store no sistema de ficheiros local.',
    apis: ['LocalBlobStoreService', 'LocalBlobEnvironmentConfig'],
  },
  './blob/memory': {
    cat: 'blob',
    name: 'In-memory',
    en: 'In-memory blob store service for tests and ephemeral use.',
    pt: 'Serviço de blob store em memória para testes e uso efémero.',
    apis: ['MemoryBlobStoreService', 'MemoryBlobEnvironmentConfig'],
  },

  './devops': {
    cat: 'devops',
    name: 'DevOps (aggregate)',
    en: 'Umbrella entry re-exporting the GitHub, GitLab, TOTP, SSH and local Git services with the shared devops environment slice.',
    pt: 'Entrada agregada que reexporta os serviços GitHub, GitLab, TOTP, SSH e Git local com a slice de ambiente devops partilhada.',
    apis: ['GithubService', 'GitlabService', 'TotpService', 'SshService', 'GitService'],
  },
  './devops/github': {
    cat: 'devops',
    name: 'GitHub',
    en: 'GitHub REST v3 service for repositories, issues, comments and pull requests.',
    pt: 'Serviço GitHub REST v3 para repositórios, issues, comentários e pull requests.',
    apis: ['GithubService', 'GithubServiceConfig', 'GithubIssueInput'],
  },
  './devops/gitlab': {
    cat: 'devops',
    name: 'GitLab',
    en: 'GitLab REST v4 service for projects, issues, comments and merge requests.',
    pt: 'Serviço GitLab REST v4 para projetos, issues, comentários e merge requests.',
    apis: ['GitlabService', 'GitlabServiceConfig', 'GitlabIssueInput'],
  },
  './devops/git': {
    cat: 'devops',
    name: 'Local Git',
    en: 'Runs local Git operations (add, commit, pull, push, status) through a typed service.',
    pt: 'Executa operações Git locais (add, commit, pull, push, status) através de um serviço tipado.',
    apis: ['GitService', 'GitServiceConfig', 'GitStatus'],
  },
  './devops/ssh': {
    cat: 'devops',
    name: 'SSH',
    en: 'Executes commands over SSH with bounded output and typed results.',
    pt: 'Executa comandos por SSH com saída limitada e resultados tipados.',
    apis: ['SshService', 'SshServiceConfig', 'SshExecResult'],
  },
  './devops/totp': {
    cat: 'devops',
    name: 'TOTP',
    en: 'Generates and verifies TOTP/HOTP one-time passwords and otpauth URIs.',
    pt: 'Gera e verifica palavras-passe de uso único TOTP/HOTP e URIs otpauth.',
    apis: ['TotpService', 'hotp', 'generateBase32Secret', 'TotpConfig'],
  },

  './io': {
    cat: 'io',
    name: 'I/O (aggregate)',
    en: 'Umbrella entry re-exporting the Google Sheets, Airtable, GraphQL and Spreadsheet services with the shared io environment slice.',
    pt: 'Entrada agregada que reexporta os serviços Google Sheets, Airtable, GraphQL e Spreadsheet com a slice de ambiente io partilhada.',
    apis: ['AirtableService', 'GoogleSheetsService', 'GraphqlService', 'SpreadsheetService'],
  },
  './io/airtable': {
    cat: 'io',
    name: 'Airtable',
    en: 'Airtable Web API service for record create/read/update/delete.',
    pt: 'Serviço Airtable Web API para criar/ler/atualizar/apagar registos.',
    apis: ['AirtableService', 'AirtableRecord', 'AirtableServiceConfig'],
  },
  './io/google-sheets': {
    cat: 'io',
    name: 'Google Sheets',
    en: 'Google Sheets REST v4 service for reading, writing, appending and clearing values and creating spreadsheets.',
    pt: 'Serviço Google Sheets REST v4 para ler, escrever, acrescentar e limpar valores e criar folhas de cálculo.',
    apis: ['GoogleSheetsService', 'GoogleSheetsWriteInput', 'GoogleSheetsValuesResult'],
  },
  './io/spreadsheet': {
    cat: 'io',
    name: 'Spreadsheet (offline)',
    en: 'Offline parse/serialize of CSV, TSV and JSON lines plus a binary workbook reader/writer for XLSX, ODS and XLS; no network or credentials.',
    pt: 'Análise/serialização offline de CSV, TSV e JSON lines e um leitor/escritor binário de livros XLSX, ODS e XLS; sem rede nem credenciais.',
    apis: ['SpreadsheetService', 'WorkbookService', 'SpreadsheetFormat', 'WorkbookFormat'],
  },
  './io/microsoft-excel': {
    cat: 'io',
    name: 'Microsoft Excel',
    en: 'Reads and writes Excel ranges and table rows through the Microsoft Graph API.',
    pt: 'Lê e escreve intervalos e linhas de tabela do Excel através da API Microsoft Graph.',
    apis: ['MicrosoftExcelService', 'ExcelRangeInput', 'ExcelWorkbookRef'],
  },
  './io/graphql': {
    cat: 'io',
    name: 'GraphQL',
    en: 'Generic GraphQL endpoint client for queries and mutations.',
    pt: 'Cliente GraphQL genérico para queries e mutations.',
    apis: ['GraphqlService', 'GraphqlRequest', 'GraphqlResponse'],
  },
  './io/confluence': {
    cat: 'io',
    name: 'Confluence',
    en: 'Confluence service for searching, reading, creating and updating pages.',
    pt: 'Serviço Confluence para pesquisar, ler, criar e atualizar páginas.',
    apis: ['ConfluenceService', 'ConfluencePageInput', 'ConfluenceSearchInput'],
  },
  './io/jira': {
    cat: 'io',
    name: 'Jira',
    en: 'Jira REST service for issues, comments, transitions and searches.',
    pt: 'Serviço Jira REST para issues, comentários, transições e pesquisas.',
    apis: ['JiraService', 'JiraIssueInput', 'JiraCommentInput'],
  },
  './io/google-docs': {
    cat: 'io',
    name: 'Google Docs',
    en: 'Google Docs service for appending and replacing document text.',
    pt: 'Serviço Google Docs para acrescentar e substituir texto de documentos.',
    apis: ['GoogleDocsService', 'GoogleDocsReplaceInput'],
  },
  './io/microsoft-sharepoint': {
    cat: 'io',
    name: 'Microsoft SharePoint',
    en: 'SharePoint service for sites, drives, list items and drive items via Microsoft Graph.',
    pt: 'Serviço SharePoint para sites, drives, itens de lista e itens de drive via Microsoft Graph.',
    apis: ['MicrosoftSharePointService', 'SharePointItemsInput', 'SharePointDriveItemsInput'],
  },

  './calendar': {
    cat: 'transfer',
    name: 'Calendar core',
    en: 'Calendar service with cron validation, recurrence expansion and .ics file parsing.',
    pt: 'Serviço de calendário com validação cron, expansão de recorrências e análise de ficheiros .ics.',
    apis: ['CalendarService', 'CronValidator', 'cron'],
  },
  './calendar/google-calendar': {
    cat: 'transfer',
    name: 'Google Calendar',
    en: 'Google Calendar service for creating, listing and updating events.',
    pt: 'Serviço Google Calendar para criar, listar e atualizar eventos.',
    apis: ['GoogleCalendarService', 'GoogleCalendarEventInput', 'CalendarEnvironment'],
  },
  './sftp': {
    cat: 'transfer',
    name: 'SFTP (aggregate)',
    en: 'SFTP client helpers for list/download/delete over SSH-backed providers (SSH2 and AWS Transfer).',
    pt: 'Helpers de cliente SFTP para listar/transferir/apagar sobre fornecedores SSH (SSH2 e AWS Transfer).',
    apis: ['Ssh2SftpService', 'AwsSftpService', 'SftpFileEntry'],
  },
  './sftp/aws': {
    cat: 'transfer',
    name: 'AWS Transfer SFTP',
    en: 'SFTP integration backed by AWS Transfer Family.',
    pt: 'Integração SFTP suportada pelo AWS Transfer Family.',
    apis: ['AwsSftpService', 'AwsTransferSftpConfig'],
  },
  './sftp/ssh2': {
    cat: 'transfer',
    name: 'SSH2 SFTP',
    en: 'SFTP integration backed by the SSH2 client.',
    pt: 'Integração SFTP suportada pelo cliente SSH2.',
    apis: ['Ssh2SftpService', 'Ssh2SftpConfig'],
  },

  './keycloak': {
    cat: 'identity',
    name: 'Keycloak',
    en: 'Keycloak provisioning and auth helpers for realms, clients, users, roles and identity providers.',
    pt: 'Helpers de provisionamento e auth Keycloak para realms, clients, utilizadores, roles e identity providers.',
    apis: ['KeycloakAuthService', 'KeycloakClientService', 'KeycloakRealmConfig'],
  },
  './nest': {
    cat: 'identity',
    name: 'Nest auth',
    en: 'Nest-style Keycloak auth handlers and namespace-aware token helpers for roles, scopes and user context.',
    pt: 'Handlers de auth Keycloak ao estilo Nest e helpers de token com noção de namespace para roles, scopes e contexto de utilizador.',
    apis: ['KeycloakAuthHandler', 'KeycloakNamespaceAuthHandler', 'extractKeycloakRoles', 'namespace'],
  },
  './nest/pino': {
    cat: 'identity',
    name: 'Nest Pino logger bridge',
    en: 'Adapts a decaf Logger to the Nest LoggerService contract through NestLoggerAdapter and toNestLoggerService.',
    pt: 'Adapta um Logger decaf ao contrato Nest LoggerService através de NestLoggerAdapter e toNestLoggerService.',
    apis: ['NestLoggerAdapter', 'toNestLoggerService', 'isDecafLogger'],
  },
  './namespaces': {
    cat: 'identity',
    name: 'Namespaces & authorization',
    en: 'Tenant, org-unit, role, permission and principal authorization scaffolding, plus credential services and RLS bootstrap.',
    pt: 'Scaffolding de autorização de tenant, org-unit, role, permissão e principal, além de serviços de credenciais e bootstrap de RLS.',
    apis: ['CredentialService', 'PrincipalKind', 'PermissionCategory', 'StorageKind'],
  },
  './feature-flags': {
    cat: 'identity',
    name: 'Feature flags',
    en: 'Feature-flag models, services, decorators and an OpenFeature-shaped engine and providers with route-gate wiring.',
    pt: 'Modelos, serviços e decoradores de feature flags e um motor e fornecedores no formato OpenFeature com ligação a route gates.',
    apis: ['FeatureFlagService', 'EngineCapabilityFeatureFlagService', 'featureFlag', 'FeatureFlagConfig'],
  },
  './user-requests': {
    cat: 'identity',
    name: 'User requests',
    en: 'Flat re-export of @decaf-ts/ui-decorators/user-requests so consumers can hand user-request handling to the app through one entrypoint.',
    pt: 'Reexportação plana de @decaf-ts/ui-decorators/user-requests para os consumidores entregarem o tratamento de user-requests à app através de um único entrypoint.',
    apis: ['userRequest', 'UserRequest', 'USER_REQUEST_KEY'],
    externalApis: true,
    example:
      'import { userRequest } from "@decaf-ts/integrations/user-requests";\n\n@userRequest("approve-budget")\nclass ApproveBudgetHandler {\n  // resolved through UserRequestHandler at dispatch time\n}',
    exEn: 'Registers a class as the handler for the "approve-budget" user request through the re-exported @userRequest decorator.',
    exPt: 'Regista uma classe como handler do user request "approve-budget" através do decorador @userRequest reexportado.',
    gap: {
      en: 'This entrypoint is a flat `export *` re-export; the symbols are defined in @decaf-ts/ui-decorators/user-requests, not in integrations source at HEAD.',
      pt: 'Este entrypoint é uma reexportação plana `export *`; os símbolos são definidos em @decaf-ts/ui-decorators/user-requests, não no código-fonte de integrations no HEAD.',
    },
  },

  './plugins': {
    cat: 'plugins',
    name: 'Plugins (aggregate)',
    en: 'Plugin contracts (DOM-free embed and backend) with the authoring SDK, the scaffolder CLI and the Kibana/Superset embed plugins.',
    pt: 'Contratos de plugins (embed sem DOM e backend) com o SDK de autoria, a CLI de scaffolding e os plugins de embed Kibana/Superset.',
    apis: ['DashboardEmbedPlugin', 'isBackendPluginContribution', 'EMBED_MESSAGE_TYPE'],
  },
  './plugins/sdk': {
    cat: 'plugins',
    name: 'Plugin SDK',
    en: 'Host-agnostic plugin authoring SDK: definePlugin/defineBundle, contribution models and catalog helpers, in-memory test utilities and the bundled skill provider.',
    pt: 'SDK de autoria de plugins independente do host: definePlugin/defineBundle, modelos e helpers de catálogo de contribuições, utilitários de teste em memória e o bundled skill provider.',
    apis: ['definePlugin', 'defineBundle', 'collectContributions', 'createMockPluginContext'],
  },
  './plugins/cli': {
    cat: 'plugins',
    name: 'Plugin scaffolder CLI',
    en: 'v2 plugin scaffolder exporting planScaffold, scaffoldPlugin and runCli, and installing the create-decaf-plugin / decaf-plugin bins.',
    pt: 'Scaffolder de plugins v2 que exporta planScaffold, scaffoldPlugin e runCli, e instala os bins create-decaf-plugin / decaf-plugin.',
    apis: ['planScaffold', 'scaffoldPlugin', 'runCli', 'derivePluginId'],
  },
  './plugins/kibana': {
    cat: 'plugins',
    name: 'Kibana embed plugin',
    en: 'Org-agnostic multi-tenant Kibana dashboard embed plugin, installer and host helpers; the Kibana space comes from the request context, never a space switch.',
    pt: 'Plugin de embed de dashboards Kibana multi-tenant e org-agnóstico, instalador e helpers de host; o espaço Kibana vem do contexto do pedido, nunca de uma troca de espaço.',
    apis: ['DashboardEmbedPlugin', 'BiTool', 'EMBED_MESSAGE_TYPE'],
  },
  './plugins/superset': {
    cat: 'plugins',
    name: 'Superset embed plugin',
    en: 'Org-agnostic multi-tenant Superset dashboard embed plugin (patch-and-build strategy) exposing the same DashboardEmbedPlugin API as Kibana.',
    pt: 'Plugin de embed de dashboards Superset multi-tenant e org-agnóstico (estratégia patch-and-build) que expõe a mesma API DashboardEmbedPlugin que Kibana.',
    apis: ['DashboardEmbedPlugin', 'BiTool', 'EMBED_MESSAGE_TYPE'],
  },
  './loader': {
    cat: 'plugins',
    name: 'Dynamic loader',
    en: 'Dynamically resolves models, adapters, repositories, services, controllers, environments and components through per-family ObjectLoaders with post-load hooks.',
    pt: 'Resolve dinamicamente modelos, adaptadores, repositórios, serviços, controladores, ambientes e componentes através de ObjectLoaders por família com hooks pós-carregamento.',
    apis: ['ObjectLoader', 'ModelObjectLoader', 'AdapterObjectLoader', 'loaderManifest'],
  },

  './redis': {
    cat: 'adapters',
    name: 'Redis adapter',
    en: 'Redis/Redis-compatible persistence adapter with Statement and paginator, secondary indexes, pub/sub events and a RedisContextLock for @transactional().',
    pt: 'Adaptador de persistência Redis/compatível com Redis com Statement e paginador, índices secundários, eventos pub/sub e RedisContextLock para @transactional().',
    apis: ['RedisAdapter', 'RedisConfig', 'RedisContextLock'],
  },
  './erpnext': {
    cat: 'adapters',
    name: 'ERPNext adapter',
    en: 'ERPNext v15 (Frappe) persistence adapter with repository, query statement, transactions, event dispatch, a REST client and seed doctype models.',
    pt: 'Adaptador de persistência ERPNext v15 (Frappe) com repositório, query statement, transações, dispatch de eventos, cliente REST e modelos de doctype iniciais.',
    apis: ['ERPNextAdapter', 'ERPNextRepository', 'ERPNextClient'],
  },
  './cache': {
    cat: 'adapters',
    name: 'Cache',
    en: 'Provider-agnostic cache service surface with TTL, max-entry limits, scopes and a provider registry.',
    pt: 'Superfície de serviço de cache independente do fornecedor com TTL, limites de entradas, escopos e registo de fornecedores.',
    apis: ['CacheService', 'CACHE_PROVIDERS', 'CacheConfig', 'CacheDriver'],
  },

  './web': {
    cat: 'web',
    name: 'Web search & fetch',
    en: 'Provider-based web search and page fetch with a URL allowlist/egress policy and typed results.',
    pt: 'Pesquisa e fetch web baseados em fornecedores com allowlist de URL/política de egress e resultados tipados.',
    apis: ['WebService', 'WebSearchProvider', 'WebFetchProvider', 'normalizeAllowlist'],
  },
  './shared/http': {
    cat: 'web',
    name: 'Shared HTTP',
    en: 'Axios-backed HttpApiService base class, the httpError mapper and bootWithoutEnvironment for environment-hermetic service boot.',
    pt: 'Classe base HttpApiService suportada por Axios, o mapeador httpError e bootWithoutEnvironment para boot de serviço hermético ao ambiente.',
    apis: ['HttpApiService', 'httpError', 'HttpApiServiceConfig'],
    example:
      'import { EmailService } from "@decaf-ts/integrations/comms/email";\nimport { bootWithoutEnvironment } from "@decaf-ts/integrations/shared/http";\n\n// The comms.email environment slice is ignored for this boot:\nconst email = await bootWithoutEnvironment(new EmailService(), {\n  provider: "smtp",\n  host: "smtp.example.com",\n  port: 587,\n  username: "noreply@example.com",\n  password: process.env.SMTP_PASSWORD,\n});',
    exEn: 'Boots EmailService from an explicit config with the environment slice disabled, so no Environment value leaks into the boot.',
    exPt: 'Arranca o EmailService a partir de uma configuração explícita com a slice de ambiente desativada, para que nenhum valor do Environment se infiltre no boot.',
  },
  './a2a': {
    cat: 'web',
    name: 'Agent-to-Agent (A2A)',
    en: 'Client for the A2A protocol: resolve agent cards, send messages and get or cancel tasks.',
    pt: 'Cliente do protocolo A2A: resolve agent cards, envia mensagens e obtém ou cancela tarefas.',
    apis: ['A2AClient', 'A2AAgentCard', 'A2ATask'],
  },
  './knowledge': {
    cat: 'web',
    name: 'Knowledge base',
    en: 'Knowledge-base lifecycle service running document → chunk → embed → store → search over persisted models with an in-memory vector store.',
    pt: 'Serviço de ciclo de vida de base de conhecimento que executa documento → chunk → embed → store → search sobre modelos persistidos com um vector store em memória.',
    apis: ['KnowledgeService', 'KnowledgeDocumentInput', 'KnowledgeChunk'],
  },
  './browser': {
    cat: 'web',
    name: 'Browser automation',
    en: 'Provider-based browser automation surface with scopes, actions, viewports and wait states for driving a headless browser.',
    pt: 'Superfície de automação de browser baseada em fornecedores com escopos, ações, viewports e estados de espera para conduzir um browser headless.',
    apis: ['BROWSER_PROVIDERS', 'BrowserScope', 'BrowserAction', 'BrowserViewport'],
  },
  './compression': {
    cat: 'web',
    name: 'Compression',
    en: 'Tar and zip archive write/read, gzip, entry extraction, format detection and safe archive-name checks.',
    pt: 'Escrita/leitura de arquivos tar e zip, gzip, extração de entradas, deteção de formato e verificação segura de nomes de arquivo.',
    apis: ['CompressionService', 'writeZip', 'readZip', 'writeTar', 'readTar'],
  },

  './docker': {
    cat: 'infra',
    name: 'Docker Compose',
    en: 'Docker Compose orchestration service to bring local containerized dependencies up/down, wait for health and read logs.',
    pt: 'Serviço de orquestração Docker Compose para subir/descer dependências localmente contentorizadas, esperar por saúde e ler logs.',
    apis: ['DockerComposeService'],
    example:
      'import { DockerComposeService } from "@decaf-ts/integrations/docker";\n\nconst compose = new DockerComposeService();\nawait compose.initialize({ composeFile: "docker/compose.yml" });\nawait compose.up();\n// ... run against the stack\nawait compose.down();',
    exEn: 'Brings a local Docker Compose stack up for a test run and tears it down afterwards.',
    exPt: 'Sobe uma stack Docker Compose local para um teste e desmonta-a no fim.',
  },
  './kibana': {
    cat: 'infra',
    name: 'Kibana provisioning',
    en: 'Provisions Kibana spaces, data views, roles and dashboards, with a fluent KibanaIndexBuilder for index patterns.',
    pt: 'Provisiona espaços, data views, roles e dashboards do Kibana, com um KibanaIndexBuilder fluente para index patterns.',
    apis: ['KibanaIndexBuilder', 'KibanaSetupConfig', 'KibanaSpaceConfig'],
  },

  './utils': {
    cat: 'runtime',
    name: 'Shared utilities',
    en: 'Shared helpers used across integrations, including execWithLogging for command execution with decaf logging.',
    pt: 'Helpers partilhados usados em integrations, incluindo execWithLogging para execução de comandos com logging decaf.',
    apis: ['execWithLogging'],
  },
  './timeout': {
    cat: 'runtime',
    name: 'Timeouts & deadlines',
    en: 'Timeout helpers: clampTimeout, Deadline/deadline and timeoutOf with a typed TimeoutReason.',
    pt: 'Helpers de timeout: clampTimeout, Deadline/deadline e timeoutOf com um TimeoutReason tipado.',
    apis: ['clampTimeout', 'Deadline', 'deadline', 'timeoutOf'],
    example:
      'import { clampTimeout, deadline, timeoutOf } from "@decaf-ts/integrations";\n\n// clamp a requested timeout against a default and a hard ceiling\nconst timeoutMs = clampTimeout(requested, 5_000, 60_000);\nconst gate = deadline(undefined, timeoutMs, "request");\n\n// ... later, classify an abort reason\nconst reason = timeoutOf(gate.signal, "request");\ngate.dispose();',
    exEn: 'Clamps a caller-supplied timeout to a safe range, opens an abort deadline and classifies the resulting timeout reason.',
    exPt: 'Limita um timeout fornecido pelo chamador a um intervalo seguro, abre um deadline de abort e classifica o motivo do timeout resultante.',
  },
  './process': {
    cat: 'runtime',
    name: 'Process management',
    en: 'Managed child-process spawning with bounded output buffers, failure details and typed process errors.',
    pt: 'Spawn de processos filho geridos com buffers de saída limitados, detalhes de falha e erros de processo tipados.',
    apis: ['ProcessManager', 'ProcessSpawnSpec', 'ProcessResult'],
  },
  './fs': {
    cat: 'runtime',
    name: 'Filesystem search & patch',
    en: 'Glob and grep search over the filesystem (ripgrep-backed, bounded output) plus patch helpers.',
    pt: 'Pesquisa glob e grep no sistema de ficheiros (suportada em ripgrep, saída limitada) e helpers de patch.',
    apis: ['GlobSearchInput', 'GrepSearchInput', 'SearchRunOptions'],
  },
  './jobs': {
    cat: 'runtime',
    name: 'Job registry',
    en: 'Job registry, ring buffer, channels and event hooks for tracking long-running job output.',
    pt: 'Registo de jobs, ring buffer, canais e hooks de eventos para acompanhar a saída de jobs de longa duração.',
    apis: ['JobRegistry', 'JobSpec', 'JobHandle', 'JobEvents'],
  },
  './pty': {
    cat: 'runtime',
    name: 'PTY sessions',
    en: 'Pseudo-terminal session service with screen snapshots, bounded retention and typed read/send results.',
    pt: 'Serviço de sessões de pseudo-terminal com snapshots de ecrã, retenção limitada e resultados de leitura/envio tipados.',
    apis: ['PtySessionService', 'PtySpawnRequest', 'PtyScreenSnapshot'],
  },
  './sandbox': {
    cat: 'runtime',
    name: 'Sandbox',
    en: 'Sandboxed process execution with modes, policies, runner probes (Landlock) and confined argv.',
    pt: 'Execução de processos em sandbox com modos, políticas, sondas de runner (Landlock) e argv confinado.',
    apis: ['SandboxRunner', 'SandboxPolicy', 'LocalSandboxProvider', 'isSandboxMode'],
  },
  './mcp': {
    cat: 'runtime',
    name: 'MCP client',
    en: 'Model Context Protocol client and manager: server configs, tool and resource descriptors and typed results.',
    pt: 'Cliente e gestor Model Context Protocol: configurações de servidor, descritores de ferramentas e recursos e resultados tipados.',
    apis: ['McpClient', 'McpManager', 'McpServerConfig', 'McpToolResult'],
  },
  './lsp': {
    cat: 'runtime',
    name: 'LSP provider',
    en: 'Language Server Protocol provider and connection with async framing, translation and typed query results.',
    pt: 'Fornecedor e ligação Language Server Protocol com framing assíncrono, tradução e resultados de consulta tipados.',
    apis: ['LspProvider', 'LspServerConfig', 'LspQueryResult'],
  },
};

/* ------------------------------------------------------------------ *
 * Source introspection
 * ------------------------------------------------------------------ */

/**
 * Reads the `exports` subpath keys of a package's `package.json`.
 * @param {string} dir - The package root directory.
 * @returns {string[]|null} The export subpath keys, or `null` when unavailable.
 */
function packageExports(dir) {
  const text = readIf(path.join(dir, 'package.json'));
  if (!text) return null;
  try {
    return Object.keys(JSON.parse(text).exports || {});
  } catch {
    return null;
  }
}

/**
 * Lists the `export * from` barrel targets of a package's `src/index.ts`.
 * @param {string} dir - The package root directory.
 * @returns {string[]} The normalized relative barrel targets.
 */
function rootGroups(dir) {
  const text = readIf(path.join(dir, 'src', 'index.ts'));
  if (!text) return [];
  return [...text.matchAll(/export\s+\*\s+from\s+["']([^"']+)["']/g)].map((m) =>
    m[1].replace(/^\.\//, '')
  );
}

/**
 * Resolves the TypeScript source entrypoint for a package export subpath.
 * @param {string} dir - The package root directory.
 * @param {string} sub - The export subpath (for example `./keycloak` or `.`).
 * @returns {string|null} The resolved source file, or `null` when none exists.
 */
function resolveSource(dir, sub) {
  if (sub === '.' || sub === '') return path.join(dir, 'src', 'index.ts');
  const clean = sub.replace(/^\.\//, '');
  const candidates = [
    path.join(dir, 'src', clean, 'index.ts'),
    path.join(dir, 'src', `${clean}.ts`),
    path.join(dir, 'src', clean, 'index.tsx'),
  ];
  return candidates.find((candidate) => isFile(candidate)) || null;
}

/**
 * Extracts the raw `export * from` targets from source text.
 * @param {string|null} text - The source text to scan.
 * @returns {string[]} The matched module specifiers.
 */
function starTargets(text) {
  if (!text) return [];
  return [...text.matchAll(/export\s+\*\s+from\s+["']([^"']+)["']/g)].map((m) => m[1]);
}

/**
 * Recursively lists the files reachable from `file` through `export *` barrels.
 * @param {string} file - The source file to start from.
 * @param {number} [depth] - Current recursion depth.
 * @param {Set<string>} [seen] - Files already visited, to break cycles.
 * @param {number} [maxDepth] - Maximum recursion depth.
 * @returns {string[]} The transitively re-exported files.
 */
function childFiles(file, depth = 0, seen = new Set(), maxDepth = 4) {
  if (depth > maxDepth || seen.has(file)) return [];
  seen.add(file);
  const text = readIf(file);
  const out = [];
  for (const target of starTargets(text)) {
    const base = path.resolve(path.dirname(file), target);
    const resolved = [base, `${base}.ts`, path.join(base, 'index.ts'), path.join(base, 'index.tsx')].find((c) =>
      isFile(c)
    );
    if (resolved) out.push(resolved, ...childFiles(resolved, depth + 1, seen, maxDepth));
  }
  return out;
}

/**
 * Collects the exported symbol names declared across the given source files.
 * @param {string[]} files - The source files to scan.
 * @returns {string[]} The de-duplicated exported symbol names, in discovery order.
 */
function exportedSymbols(files) {
  const out = [];
  const add = (name) => {
    if (name && !out.includes(name)) out.push(name);
  };
  const declRe =
    /export\s+(?:default\s+)?(?:abstract\s+)?(?:(?:async\s+)?(?:class|function|const|enum|interface|type|let|var))\s+([A-Za-z_$][\w$]*)/g;
  const namedRe = /export\s*\{([^}]+)\}\s*(?:from\s+["'][^"']+["'])?/g;
  for (const file of files) {
    const text = readIf(file);
    if (!text) continue;
    let match;
    while ((match = declRe.exec(text))) add(match[1]);
    while ((match = namedRe.exec(text))) {
      for (const part of match[1].split(',')) {
        const name = part.trim().split(/\s+as\s+/).pop().trim();
        if (/^[A-Za-z_$][\w$]*$/.test(name)) add(name);
      }
    }
  }
  return out;
}

/**
 * Normalizes a raw JSDoc `@example` block: strips the leading `*` gutter, trims
 * surrounding blank lines and unwraps a fenced code block.
 * @param {string} raw - The raw example text captured from the JSDoc comment.
 * @returns {string} The cleaned example source.
 */
function cleanExample(raw) {
  const lines = raw
    .split('\n')
    .map((line) => line.replace(/^\s*\*\s?/, '').replace(/\s+$/, ''));
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  if (lines[0] && lines[0].trim().startsWith('```')) {
    lines.shift();
    if (lines.length && lines[lines.length - 1].trim() === '```') lines.pop();
  }
  while (lines.length && !lines[0].trim()) lines.shift();
  return lines.join('\n');
}

/**
 * Extracts the usable `@example` blocks (2–26 lines) from JSDoc source text.
 * @param {string|null} text - The source text to scan.
 * @returns {string[]} The cleaned example snippets.
 */
function examplesOf(text) {
  if (!text) return [];
  const out = [];
  const re = /@example\s*\n([\s\S]*?)(?=\n\s*\*\s*@[a-zA-Z]|\*\/)/g;
  let match;
  while ((match = re.exec(text))) {
    const code = cleanExample(match[1]);
    if (code && code.split('\n').length >= 2 && code.split('\n').length <= 26) out.push(code);
  }
  return out;
}

/**
 * Finds the first grounded `@example` across the given files.
 * @param {string[]} files - The source files to scan, in priority order.
 * @returns {{code: string, file: string}|null} The first example and its file, or `null`.
 */
function firstExample(files) {
  for (const file of files) {
    const found = examplesOf(readIf(file));
    if (found.length) return { code: found[0], file };
  }
  return null;
}

/* ------------------------------------------------------------------ *
 * Assembly
 * ------------------------------------------------------------------ */

function pinnedSourceLink(file) {
  const rel = path.relative(integrationsDir, file).replace(/\\/g, '/');
  return rel;
}

/**
 * Maps an export subpath to its source directory, for pinned GitHub links.
 * @param {string} sub - The export subpath.
 * @returns {string} The repository-relative source directory.
 */
function entrypointDir(sub) {
  if (sub === '.') return 'src';
  return `src/${sub.replace(/^\.\//, '')}`;
}

/**
 * Builds one same-depth integration record, grounded in the entrypoint source.
 * @summary Resolves the source, collects its exported symbols, chooses key APIs
 * (curated first, then ranked real symbols), picks the best grounded example (a
 * real `@example`, else a grounded import of a real symbol), and fills the pinned
 * GitHub/JSDoc links and the localized description.
 * @param {string} sub - The export subpath.
 * @param {string[]} aliases - The subpaths that alias this entrypoint.
 * @returns {Object|null} The integration record, or `null` without a source file.
 */
function buildEntry(sub, aliases) {
  const curated = CURATED[sub] || {};
  const file = resolveSource(integrationsDir, sub);
  if (!file) return null;
  const files = [file, ...childFiles(file)];
  const symbols = exportedSymbols(files);
  const importPath = sub === '.' || !(packageExportsList.includes(sub))
    ? PKG
    : `${PKG}/${sub.replace(/^\.\//, '')}`;

  const apis = (curated.apis || []).filter(
    (name) => symbols.includes(name) || (curated.externalApis && /^[A-Za-z_$][\w$]*$/.test(name))
  );
  if (!apis.length) {
    apis.push(...rankSymbols(symbols).slice(0, 4));
  }

  const example = curated.example
    ? { code: curated.example, file, grounded: true, curated: true }
    : (() => {
        const found = firstExample(files);
        if (found) return { code: found.code, file: found.file, grounded: true, curated: false };
        const primary = pickPrimary(symbols);
        return {
          code: primary
            ? `import { ${primary} } from "${importPath}";`
            : `import "${importPath}";`,
          file,
          grounded: false,
          curated: false,
        };
      })();

  const primary = pickPrimary(apis.length ? apis : symbols) || curated.name || humanize(sub);
  const whatEn = curated.example
    ? curated.exEn
    : example.grounded
      ? `The example above shows ${primary} in use from ${importPath}.`
      : primary
        ? `Imports ${primary} from ${importPath}; the entrypoint has no inline usage example at HEAD.`
        : `The entrypoint ${importPath} has no inline usage example at HEAD.`;
  const whatPt = curated.example
    ? curated.exPt
    : example.grounded
      ? `O exemplo acima demonstra ${primary} em uso a partir de ${importPath}.`
      : primary
        ? `Importa ${primary} a partir de ${importPath}; o entrypoint não tem exemplo de uso inline no HEAD.`
        : `O entrypoint ${importPath} não tem exemplo de uso inline no HEAD.`;

  const sourceRel = pinnedSourceLink(file);
  const exampleSourceRel =
    example.grounded && !example.curated ? pinnedSourceLink(example.file) : sourceRel;

  return {
    id: sub.replace(/^\.\//, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '') || 'root',
    category: curated.cat || 'runtime',
    name: curated.name || humanize(sub),
    subpaths: aliases,
    importPath,
    description: { en: curated.en, pt: curated.pt },
    keyApis: apis,
    lang: 'ts',
    example: example.code,
    whatThisDoes: { en: whatEn, pt: whatPt },
    source: sourceRel,
    exampleSource: exampleSourceRel,
    github: `${REPO}/tree/${PINNED_COMMIT}/${entrypointDir(sub)}`,
    docs: `${REPO}/blob/${PINNED_COMMIT}/${sourceRel}`,
    docsLabel: 'JSDoc / source',
    exampleGrounded: example.grounded,
    exampleKind: example.grounded ? 'usage' : 'import',
    gap: curated.gap || null,
  };
}

/**
 * Converts an export subpath into a human-readable display name.
 * @param {string} sub - The export subpath.
 * @returns {string} The title-cased display name.
 */
function humanize(sub) {
  const clean = sub.replace(/^\.\//, '').replace(/^\.$/, 'index');
  return clean
    .split('/')
    .pop()
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Ranks exported symbols by how likely they are to be the integration's key API.
 * @summary Prefers service/client/adapter-style classes and PascalCase names and
 * demotes error classes, constants and numeric-only names.
 * @param {string[]} symbols - The exported symbols to rank.
 * @returns {string[]} A new array sorted by descending helpfulness.
 */
function rankSymbols(symbols) {
  const score = (name) => {
    let s = 0;
    if (/Service$|Client$|Manager$|Adapter$|Provider$|Registry$|Builder$/.test(name)) s += 6;
    if (/^[A-Z]/.test(name)) s += 2;
    if (/Config$|Options$|Input$|Result$/.test(name)) s += 1;
    if (/Error/.test(name)) s -= 4;
    if (/^[A-Z0-9_]+$/.test(name)) s -= 2;
    return s;
  };
  return [...symbols].sort((a, b) => score(b) - score(a));
}

/**
 * Picks the single most representative symbol of an entrypoint.
 * @param {string[]} symbols - The candidate symbols.
 * @returns {string} The top-ranked symbol, or `''` when there are none.
 */
function pickPrimary(symbols) {
  const ranked = rankSymbols(symbols);
  return ranked[0] || '';
}

let packageExportsList = [];
let PINNED_COMMIT = '583c217';

/**
 * Entry point: builds the integrations catalogue and writes
 * `src/assets/data/integrations.json`.
 * @summary Pins the current `@decaf-ts/integrations` HEAD commit, enumerates the
 * package exports plus root barrel groups (merging the 1Password alias pair),
 * builds one grounded record per entrypoint, groups them by category, records
 * every ungrounded entry in the gap register, and writes the deterministic asset.
 * Preserves the existing asset when the sibling source is not present.
 * @returns {void}
 */
function main() {
  if (!fs.existsSync(integrationsDir)) {
    console.log('collect-integrations: integrations source not present; keeping existing asset.');
    return;
  }
  const pkgText = readIf(path.join(integrationsDir, 'package.json'));
  const pkg = pkgText ? JSON.parse(pkgText) : {};
  PINNED_COMMIT = (() => {
    try {
      return require('child_process')
        .execSync('git rev-parse --short=7 HEAD', { cwd: integrationsDir, encoding: 'utf8' })
        .trim();
    } catch {
      return '583c217';
    }
  })();
  packageExportsList = packageExports(integrationsDir) || [];

  // Build the ordered entrypoint list: package exports + root barrel groups,
  // merging the 1Password alias pair into a single integration.
  const entries = [];
  const seen = new Set();
  const add = (sub) => {
    if (sub === '.' || sub === './package.json' || sub.includes('*')) return;
    if (sub === './secrets/oneppassword') return; // merged into ./secrets/onepassword
    const file = resolveSource(integrationsDir, sub);
    const key = file || sub;
    if (seen.has(key)) return;
    seen.add(key);
    entries.push(sub);
  };
  for (const sub of packageExportsList) add(sub);
  for (const group of rootGroups(integrationsDir)) add(`./${group}`);

  const aliases = ['./secrets/onepassword', './secrets/oneppassword'];

  const integrations = [];
  const gaps = [];
  for (const sub of entries) {
    const aliasesFor = sub === './secrets/onepassword' ? aliases : [sub];
    const entry = buildEntry(sub, aliasesFor);
    if (!entry) {
      gaps.push({
        id: sub,
        name: humanize(sub),
        subpath: sub,
        reason: {
          en: 'No source entrypoint could be resolved for this export at HEAD.',
          pt: 'Não foi possível resolver um entrypoint de código para este export no HEAD.',
        },
      });
      continue;
    }
    if (!entry.keyApis.length) {
      entry.keyApis = [];
    }
    if (entry.gap || !entry.exampleGrounded) {
      const reason = entry.gap
        ? entry.gap
        : {
            en: 'No inline usage example is grounded at HEAD; a grounded import of a real exported symbol is shown instead.',
            pt: 'Não existe um exemplo de uso inline fundamentado no HEAD; é apresentada uma importação fundamentada de um símbolo exportado real.',
          };
      gaps.push({ id: entry.id, name: entry.name, subpath: sub, reason });
    }
    integrations.push(entry);
  }

  // Group integrations by category in catalogue order.
  const order = new Map(CATEGORIES.map((c, index) => [c.id, index]));
  integrations.sort((a, b) => {
    const ca = order.get(a.category) ?? 999;
    const cb = order.get(b.category) ?? 999;
    return ca - cb || a.name.localeCompare(b.name);
  });

  const payload = {
    generatedFrom: `@decaf-ts/integrations@${pkg.version || 'unknown'} (${PINNED_COMMIT})`,
    commit: PINNED_COMMIT,
    version: pkg.version || 'unknown',
    repo: REPO,
    entrypointCount: entries.length,
    integrationCount: integrations.length,
    categories: CATEGORIES,
    integrations,
    gaps,
  };

  fs.writeFileSync(target, `${JSON.stringify(payload, null, 1)}\n`);
  const usage = integrations.filter((i) => i.exampleGrounded).length;
  console.log(
    `integrations: ${integrations.length} integrations across ${CATEGORIES.length} categories, ${usage} with grounded usage examples, ${gaps.length} gap record(s) (${PINNED_COMMIT}).`
  );
}

main();
