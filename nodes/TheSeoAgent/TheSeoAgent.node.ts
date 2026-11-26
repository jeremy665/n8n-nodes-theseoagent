import { NodeConnectionTypes, type INodeType, type INodeTypeDescription } from 'n8n-workflow'

// Declarative node over The SEO Agent public REST API (v1). All routing lives
// in the description; there is no execute method. The three agent operations
// (Generate, Keyword Research Run, Audit Run) are async on the API side: they
// return 202 with job_id + poll_url. Poll with Job > Get plus a Wait node;
// this node deliberately does not block on long-running jobs.

export class TheSeoAgent implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'The SEO Agent',
    name: 'theSeoAgent',
    icon: {
      light: 'file:../../icons/theseoagent.svg',
      dark: 'file:../../icons/theseoagent.dark.svg',
    },
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
    description:
      'Keyword research with real search data, deep SEO audits, fact-checked article generation and CMS publishing via The SEO Agent',
    defaults: {
      name: 'The SEO Agent',
    },
    usableAsTool: true,
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    credentials: [
      {
        name: 'theSeoAgentApi',
        required: true,
      },
    ],
    requestDefaults: {
      baseURL: '={{$credentials.baseUrl}}',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    },
    properties: [
      {
        displayName: 'Resource',
        name: 'resource',
        type: 'options',
        noDataExpression: true,
        options: [
          {
            name: 'Article',
            value: 'article',
          },
          {
            name: 'Audit',
            value: 'audit',
          },
          {
            name: 'Job',
            value: 'job',
          },
          {
            name: 'Keyword Research',
            value: 'keywordResearch',
          },
          {
            name: 'Project',
            value: 'project',
          },
        ],
        default: 'article',
      },

      // ----------------------------------
      //         article operations
      // ----------------------------------
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: {
          show: {
            resource: ['article'],
          },
        },
        options: [
          {
            name: 'Generate',
            value: 'generate',
            action: 'Generate an article',
            description:
              'Queue a fact-checked article for a keyword (async, returns job_id to poll)',
            routing: {
              request: {
                method: 'POST',
                url: '/agents/generate',
              },
            },
          },
          {
            name: 'Get',
            value: 'get',
            action: 'Get an article',
            description: 'Fetch one article by ID, including the full content',
            routing: {
              request: {
                method: 'GET',
                // encodeURIComponent so an expression-fed ID containing / ? #
                // cannot rewrite the request path or inject query params.
                url: '={{ "/articles/" + encodeURIComponent($parameter.articleId) }}',
              },
            },
          },
          {
            name: 'Get Many',
            value: 'getMany',
            action: 'Get many articles',
            description: 'List articles, newest first, with cursor pagination',
            routing: {
              request: {
                method: 'GET',
                url: '/articles',
              },
            },
          },
          {
            name: 'Publish',
            value: 'publish',
            action: 'Publish an article',
            description:
              'Publish an existing article to its connected CMS (WordPress, Webflow, Shopify, Wix, Ghost or webhook)',
            routing: {
              request: {
                method: 'POST',
                url: '/agents/publish',
              },
            },
          },
        ],
        default: 'getMany',
      },

      // article: generate
      {
        displayName: 'Project ID',
        name: 'projectId',
        type: 'string',
        required: true,
        default: '',
        description: 'UUID of the project to generate the article for (Project > Get Many)',
        displayOptions: {
          show: {
            resource: ['article'],
            operation: ['generate'],
          },
        },
        routing: {
          send: {
            type: 'body',
            property: 'project_id',
          },
        },
      },
      {
        displayName: 'Keyword',
        name: 'keyword',
        type: 'string',
        required: true,
        default: '',
        description: 'Target keyword or topic for the article (2-120 characters)',
        displayOptions: {
          show: {
            resource: ['article'],
            operation: ['generate'],
          },
        },
        routing: {
          send: {
            type: 'body',
            property: 'keyword',
          },
        },
      },
      {
        displayName: 'Guide',
        name: 'guide',
        type: 'string',
        default: '',
        description: 'Optional short angle or guide for the article (max 200 characters)',
        displayOptions: {
          show: {
            resource: ['article'],
            operation: ['generate'],
          },
        },
        routing: {
          send: {
            type: 'body',
            property: 'guide',
            value: '={{ $value || undefined }}',
          },
        },
      },
      {
        displayName: 'Custom Instructions',
        name: 'customInstructions',
        type: 'string',
        default: '',
        description: 'Optional extra instructions for the writer (max 500 characters)',
        displayOptions: {
          show: {
            resource: ['article'],
            operation: ['generate'],
          },
        },
        routing: {
          send: {
            type: 'body',
            property: 'custom_instructions',
            value: '={{ $value || undefined }}',
          },
        },
      },

      // article: get
      {
        displayName: 'Article ID',
        name: 'articleId',
        type: 'string',
        required: true,
        default: '',
        description: 'UUID of the article to fetch',
        displayOptions: {
          show: {
            resource: ['article'],
            operation: ['get'],
          },
        },
      },

      // article: get many
      {
        displayName: 'Project ID',
        name: 'projectId',
        type: 'string',
        default: '',
        description: 'Only return articles belonging to this project UUID',
        displayOptions: {
          show: {
            resource: ['article'],
            operation: ['getMany'],
          },
        },
        routing: {
          send: {
            type: 'query',
            property: 'project_id',
            value: '={{ $value || undefined }}',
          },
        },
      },
      {
        displayName: 'Status',
        name: 'status',
        type: 'string',
        default: '',
        description: 'Only return articles with this status (e.g. draft, published)',
        displayOptions: {
          show: {
            resource: ['article'],
            operation: ['getMany'],
          },
        },
        routing: {
          send: {
            type: 'query',
            property: 'status',
            value: '={{ $value || undefined }}',
          },
        },
      },
      {
        displayName: 'Limit',
        name: 'limit',
        type: 'number',
        typeOptions: {
          minValue: 1,
        },
        default: 50,
        description: 'Max number of results to return',
        displayOptions: {
          show: {
            resource: ['article'],
            operation: ['getMany'],
          },
        },
        routing: {
          send: {
            type: 'query',
            property: 'limit',
          },
        },
      },
      {
        displayName: 'Cursor',
        name: 'cursor',
        type: 'string',
        default: '',
        description:
          'Pagination cursor: pass the next_cursor value from the previous page to fetch the next one',
        displayOptions: {
          show: {
            resource: ['article'],
            operation: ['getMany'],
          },
        },
        routing: {
          send: {
            type: 'query',
            property: 'cursor',
            value: '={{ $value || undefined }}',
          },
        },
      },

      // article: publish
      {
        displayName: 'Article ID',
        name: 'articleId',
        type: 'string',
        required: true,
        default: '',
        description: 'UUID of the article to publish',
        displayOptions: {
          show: {
            resource: ['article'],
            operation: ['publish'],
          },
        },
        routing: {
          send: {
            type: 'body',
            property: 'article_id',
          },
        },
      },

      // ----------------------------------
      //         audit operations
      // ----------------------------------
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: {
          show: {
            resource: ['audit'],
          },
        },
        options: [
          {
            name: 'Run',
            value: 'run',
            action: 'Run an SEO audit',
            description:
              'Run the full SEO audit for a domain (async, returns job_id + report_url; capped at 5 runs per day)',
            routing: {
              request: {
                method: 'POST',
                url: '/agents/audit',
              },
            },
          },
        ],
        default: 'run',
      },
      {
        displayName: 'Domain',
        name: 'domain',
        type: 'string',
        required: true,
        default: '',
        placeholder: 'example.com',
        description: 'Bare domain to audit, e.g. example.com (no protocol)',
        displayOptions: {
          show: {
            resource: ['audit'],
            operation: ['run'],
          },
        },
        routing: {
          send: {
            type: 'body',
            property: 'domain',
          },
        },
      },

      // ----------------------------------
      //         job operations
      // ----------------------------------
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: {
          show: {
            resource: ['job'],
          },
        },
        options: [
          {
            name: 'Get',
            value: 'get',
            action: 'Get a job',
            description:
              'Poll the status of an async job (article generation, keyword research or audit)',
            routing: {
              request: {
                method: 'GET',
                // encodeURIComponent so an expression-fed ID containing / ? #
                // cannot rewrite the request path or inject query params.
                url: '={{ "/jobs/" + encodeURIComponent($parameter.jobId) }}',
              },
            },
          },
        ],
        default: 'get',
      },
      {
        displayName: 'Job ID',
        name: 'jobId',
        type: 'string',
        required: true,
        default: '',
        description: 'UUID of the job, from the job_id field of an async operation response',
        displayOptions: {
          show: {
            resource: ['job'],
            operation: ['get'],
          },
        },
      },

      // ----------------------------------
      //     keyword research operations
      // ----------------------------------
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: {
          show: {
            resource: ['keywordResearch'],
          },
        },
        options: [
          {
            name: 'Run',
            value: 'run',
            action: 'Run keyword research',
            description:
              'Run the keyword research pipeline for a project (async, returns job_id; capped at 10 runs per day)',
            routing: {
              request: {
                method: 'POST',
                url: '/agents/keyword-research',
              },
            },
          },
        ],
        default: 'run',
      },
      {
        displayName: 'Project ID',
        name: 'projectId',
        type: 'string',
        required: true,
        default: '',
        description: 'UUID of the project to research keywords for (must have a domain set)',
        displayOptions: {
          show: {
            resource: ['keywordResearch'],
            operation: ['run'],
          },
        },
        routing: {
          send: {
            type: 'body',
            property: 'project_id',
          },
        },
      },

      // ----------------------------------
      //         project operations
      // ----------------------------------
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: {
          show: {
            resource: ['project'],
          },
        },
        options: [
          {
            name: 'Get Many',
            value: 'getMany',
            action: 'Get many projects',
            description: 'List the projects (sites) on your account',
            routing: {
              request: {
                method: 'GET',
                url: '/projects',
              },
            },
          },
        ],
        default: 'getMany',
      },
    ],
  }
}
