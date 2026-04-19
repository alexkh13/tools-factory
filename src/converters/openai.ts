import type { Tool } from '../types.js';

export interface OpenAIToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: any;
  };
}

export function toOpenAITool(tool: Tool): OpenAIToolDefinition {
  return {
    type: 'function',
    function: {
      name: tool.definition.name,
      description: tool.definition.description,
      parameters: tool.definition.parameters,
    },
  };
}

export function toOpenAITools(tools: Tool[]): OpenAIToolDefinition[] {
  return tools.map(toOpenAITool);
}
