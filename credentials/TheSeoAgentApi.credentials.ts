import type {
  IAuthenticateGeneric,
  Icon,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
} from 'n8n-workflow'

export class TheSeoAgentApi implements ICredentialType {
  name = 'theSeoAgentApi'

  displayName = 'The SEO Agent API'

  icon: Icon = {
    light: 'file:../icons/theseoagent.svg',
    dark: 'file:../icons/theseoagent.dark.svg',
  }

  documentationUrl = 'https://www.theseoagent.ai/docs/api'

  properties: INodeProperties[] = [
    {
      displayName: 'API Key',
      name: 'apiKey',
      type: 'string',
      typeOptions: { password: true },
      default: '',
      required: true,
      description:
        'Your sk_live_... API key. Mint one at https://www.theseoagent.ai/settings/api-keys (org admin only).',
    },
    {
      displayName: 'Base URL',
      name: 'baseUrl',
      type: 'string',
      default: 'https://www.theseoagent.ai/api/v1',
      description: 'Base URL of The SEO Agent REST API. Keep the default unless told otherwise.',
    },
  ]

  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: {
      headers: {
        Authorization: '=Bearer {{$credentials.apiKey}}',
        'X-Integration-Source': 'n8n',
      },
    },
  }

  test: ICredentialTestRequest = {
    request: {
      baseURL: '={{$credentials.baseUrl}}',
      url: '/projects',
    },
  }
}
