import type { Tool } from '../types.js';

export interface VercelTool {
  description: string;
  parameters: any;
  execute?: (args: any) => Promise<any>;
}

export function toVercelTool(tool: Tool): VercelTool {
  return {
    description: tool.definition.description,
    parameters: tool.definition.parameters,
    execute: tool.execute,
  };
}

export function toVercelTools(tools: Tool[]): Record<string, VercelTool> {
  const result: Record<string, VercelTool> = {};
  for (const tool of tools) {
    result[tool.definition.name] = toVercelTool(tool);
  }
  return result;
}
