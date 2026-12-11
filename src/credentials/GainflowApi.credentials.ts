import type {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  Icon,
  INodeProperties,
} from "n8n-workflow"

export class GainflowApi implements ICredentialType {
  name = "gainflowApi"

  displayName = "Gainflow API"

  documentationUrl = "https://docs.gainflow.ai/authentication"

  icon: Icon = {
    light: "file:gainflow.svg",
    dark: "file:gainflow.dark.svg",
  }

  properties: INodeProperties[] = [
    {
      displayName: "API Key",
      name: "apiKey",
      type: "string",
      typeOptions: { password: true },
      required: true,
      default: "",
      description: "API key (gf_live_*) from app.gainflow.ai/api-keys.",
    },
    {
      displayName: "Base URL",
      name: "baseUrl",
      type: "string",
      default: "https://api.gainflow.ai",
      description: "Gainflow API base URL.",
    },
  ]

  authenticate: IAuthenticateGeneric = {
    type: "generic",
    properties: {
      headers: {
        Authorization: "=Bearer {{$credentials.apiKey}}",
      },
    },
  }

  test: ICredentialTestRequest = {
    request: {
      baseURL: "={{$credentials.baseUrl}}",
      url: "/v1/account/balance",
      method: "GET",
    },
  }
}
