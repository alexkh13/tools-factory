import { describe, it, expect } from 'vitest';
import { ToolRegistry } from '../src/registry.js';
import { createSmartTool } from '../src/graphql/factory.js';
import type { ToolProgress } from '../src/types.js';

describe('SmartTool with Multi-turn and Middleware', () => {
  it('should translate prompt to GQL, handle retries, and yield progress', async () => {
    const registry = new ToolRegistry();

    // Mock SDL
    const sdl = `
      type Query {
        user(id: ID!): User
      }
      type User {
        id: ID!
        username: String
        severity: Int
      }
    `;

    // Mock Resolvers
    const resolvers = {
      user: ({ id }: { id: string }) => ({
        id,
        username: 'alice',
        severity: 3,
      }),
    };

    // Mock Translator that fails once then succeeds
    let calls = 0;
    const translator = async function* (prompt: string, sdl: string) {
      calls++;
      yield { type: 'thinking', message: `Thinking step ${calls}` };
      
      if (calls === 1) {
        // Return a broken query to trigger retry
        return { query: 'query { broken }' };
      }
      
      return { 
        query: 'query GetUser($id: ID!) { user(id: $id) { id username severity } }',
        variables: { id: '1' }
      };
    };

    const smartTool = createSmartTool({
      name: 'user_finder',
      description: 'Finds users by prompt',
      sdl,
      resolvers,
      translator,
    });

    registry.register(smartTool);

    // Global middleware to track progress
    const progressLog: string[] = [];
    registry.useInput(async function* (params) {
      progressLog.push(`Input: ${params}`);
      return params;
    });

    registry.useOutput(async function* (result) {
      progressLog.push(`Output keys: ${Object.keys(result).join(',')}`);
      return result;
    });

    const stream = registry.executeStream('user_finder', 'Find user 1');
    const chunks: any[] = [];
    
    for await (const chunk of stream) {
      chunks.push(chunk);
      if (chunk.type) {
        progressLog.push(`Stream: ${chunk.type} - ${chunk.message}`);
      }
    }

    // Verify retries happened
    expect(calls).toBe(2);
    
    // Verify progress log
    expect(progressLog).toContain('Input: Find user 1');
    expect(progressLog).toContain('Stream: thinking - Translating prompt to GraphQL query...');
    expect(progressLog).toContain('Stream: error - Query failed, retrying (1/3)...');
    expect(progressLog).toContain('Stream: progress - Query successful');
    expect(progressLog).toContain('Output keys: user');

    // Verify final result
    const finalResult = chunks[chunks.length - 1];
    expect(finalResult.user.username).toBe('alice');
    expect(finalResult.user.severity).toBe(3);
  });
});
