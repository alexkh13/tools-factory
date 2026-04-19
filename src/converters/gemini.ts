import type { Tool } from '../types.js';

export interface GeminiFunctionDeclaration {
  name: string;
  description: string;
  parameters: any;
}

export function toGeminiFunctionDeclaration(tool: Tool): GeminiFunctionDeclaration {
  return {
    name: tool.definition.name,
    description: tool.definition.description,
    parameters: tool.definition.parameters,
  };
}

export function toGeminiFunctionDeclarations(tools: Tool[]): GeminiFunctionDeclaration[] {
  return tools.map(toGeminiFunctionDeclaration);
}
