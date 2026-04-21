import { z } from 'zod';
import { zodToJsonSchema } from 'zod-to-json-schema';
import type { Tool, ToolDefinition, ZodTool, ZodToolDefinition } from './types.js';

export function createTool<P, R>(
  definition: ToolDefinition<P>,
  execute: (params: P) => Promise<R>
): Tool<P, R> {
  return {
    definition,
    execute: async function* (params: P) {
      const result = await execute(params);
      yield result;
      return result;
    },
  };
}

export function createZodTool<S extends z.ZodTypeAny, R>(
  definition: ZodToolDefinition<S>,
  execute: (params: z.infer<S>) => Promise<R>
): ZodTool<S, R> {
  const jsonSchema = zodToJsonSchema(definition.schema as any, {
    target: 'openApi3',
  });

  const toolDefinition: ToolDefinition<z.infer<S>> = {
    name: definition.name,
    description: definition.description,
    parameters: jsonSchema as any,
  };

  return {
    definition: toolDefinition,
    zodDefinition: definition,
    execute: async function* (params: z.infer<S>) {
      const validatedParams = definition.schema.parse(params);
      const result = await execute(validatedParams);
      yield result;
      return result;
    },
  };
}
