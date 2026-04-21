import { z } from 'zod';
import { graphql, buildSchema, type GraphQLSchema, type ExecutionResult } from 'graphql';
import type { Tool, ToolProgress, ToolDefinition } from '../types.js';

export interface GraphQLToolConfig {
  name: string;
  description: string;
  sdl: string;
  resolvers: Record<string, any>;
}

export function createGraphQLTool(config: GraphQLToolConfig): Tool<string, any> {
  const schema = buildSchema(config.sdl);

  const toolDefinition: ToolDefinition<string> = {
    name: config.name,
    description: config.description,
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'The GraphQL query to execute' },
        variables: { type: 'object', description: 'Variables for the query' },
      },
      required: ['query'],
    },
  };

  return {
    definition: toolDefinition,
    execute: async (params: any) => {
      const { query, variables } = typeof params === 'string' ? { query: params } : params;
      const result = await graphql({
        schema,
        source: query,
        rootValue: config.resolvers,
        variableValues: variables,
      });
      return result;
    },
  };
}

export type Translator = (
  prompt: string,
  sdl: string,
  context?: any
) => AsyncGenerator<ToolProgress, { query: string; variables?: any }, void>;

export interface SmartToolConfig {
  name: string;
  description: string;
  sdl: string;
  resolvers: Record<string, any>;
  translator: Translator;
}

export function createSmartTool(config: SmartToolConfig): Tool<string, any> {
  const schema = buildSchema(config.sdl);

  const toolDefinition: ToolDefinition<string> = {
    name: config.name,
    description: config.description,
    parameters: {
      type: 'string',
      description: 'A natural language prompt describing what you want to achieve',
    },
  };

  return {
    definition: toolDefinition,
    execute: async function* (prompt: string): AsyncGenerator<ToolProgress | any, any, void> {
      yield { type: 'thinking', message: 'Translating prompt to GraphQL query...' };

      let retryCount = 0;
      const maxRetries = 3;
      let lastError: string | null = null;

      while (retryCount < maxRetries) {
        const translatorGen = config.translator(
          lastError ? `PREVIOUS ERROR: ${lastError}\nPROMPT: ${prompt}` : prompt,
          config.sdl
        );

        let nextTranslator = await translatorGen.next();
        while (!nextTranslator.done) {
          yield nextTranslator.value;
          nextTranslator = await translatorGen.next();
        }

        const { query, variables } = nextTranslator.value;
        yield { type: 'debug', message: 'Executing query', data: { query, variables } };

        const result: ExecutionResult = await graphql({
          schema,
          source: query,
          rootValue: config.resolvers,
          variableValues: variables,
        });

        if (result.errors && result.errors.length > 0) {
          retryCount++;
          lastError = JSON.stringify(result.errors);
          yield { type: 'error', message: `Query failed, retrying (${retryCount}/${maxRetries})...`, data: result.errors };
          continue;
        }

        yield { type: 'progress', message: 'Query successful', data: result.data };
        yield result.data; // Yield actual result
        return result.data;
      }

      throw new Error(`Failed to execute smart tool after ${maxRetries} retries. Last error: ${lastError}`);
    },
  };
}
