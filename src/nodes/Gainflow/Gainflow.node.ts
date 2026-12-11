import {
  type IDataObject,
  type IExecuteFunctions,
  type INodeExecutionData,
  type INodeType,
  type INodeTypeDescription,
  NodeConnectionTypes,
  NodeOperationError,
} from "n8n-workflow"
import { executeOperation } from "../../adapters/execute-operation.ts"
import { createN8nHttpPort } from "../../adapters/http-port.ts"
import { gainflowProperties } from "./properties/index.ts"

export class Gainflow implements INodeType {
  description: INodeTypeDescription = {
    displayName: "Gainflow",
    name: "gainflow",
    icon: {
      light: "file:gainflow.svg",
      dark: "file:gainflow.dark.svg",
    },
    group: ["transform"],
    version: 1,
    subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
    description:
      "Look up brand styleguides and KYB/MCC data, scrape, map and crawl sites, search the web, and watch pages for changes with Gainflow.",
    defaults: {
      name: "Gainflow",
    },
    usableAsTool: true,
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    credentials: [
      {
        name: "gainflowApi",
        required: true,
      },
    ],
    properties: gainflowProperties,
  }

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData()
    const port = createN8nHttpPort(this)
    const returnData: INodeExecutionData[] = []

    for (let i = 0; i < items.length; i++) {
      const result = await executeOperation(this, i, port)
      if (result.ok) {
        returnData.push({
          json: result.value as IDataObject,
          pairedItem: { item: i },
        })
        continue
      }

      if (this.continueOnFail()) {
        returnData.push({
          json: {
            error: result.error.detail || result.error.title,
            code: result.error.code,
            status: result.error.status,
            request_id: result.error.requestId,
          },
          pairedItem: { item: i },
        })
        continue
      }

      throw new NodeOperationError(
        this.getNode(),
        result.error.detail || result.error.title,
        { itemIndex: i }
      )
    }

    return [returnData]
  }
}
