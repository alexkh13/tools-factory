import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { createTool, createZodTool } from '../src/factory.js';

async function getFinalValue(gen: any) {
  let last;
  for await (const val of gen) {
    last = val;
  }
  return last;
}

describe('createTool', () => {
  it('should create a tool with the given definition and execute function', async () => {
    const definition = {
      name: 'add',
      description: 'Adds two numbers',
      parameters: {
        type: 'object',
        properties: {
          a: { type: 'number' },
          b: { type: 'number' },
        },
        required: ['a', 'b'],
      } as any,
    };

    const execute = async ({ a, b }: { a: number; b: number }) => a + b;

    const tool = createTool(definition, execute);

    expect(tool.definition).toEqual(definition);
    const result = await getFinalValue(tool.execute({ a: 1, b: 2 }));
    expect(result).toBe(3);
  });
});

describe('createZodTool', () => {
  it('should create a tool with zod schema and validate params', async () => {
    const schema = z.object({
      name: z.string(),
      age: z.number().optional(),
    });

    const definition = {
      name: 'greet',
      description: 'Greets a person',
      schema,
    };

    const execute = async ({ name, age }: { name: string; age?: number | undefined }) => {
      return `Hello ${name}${age ? `, you are ${age}` : ''}`;
    };

    const tool = createZodTool(definition, execute);

    expect(tool.definition.name).toBe('greet');
    expect(tool.definition.parameters).toBeDefined();

    const result = await getFinalValue(tool.execute({ name: 'Alice', age: 30 }));
    expect(result).toBe('Hello Alice, you are 30');

    const resultNoAge = await getFinalValue(tool.execute({ name: 'Bob' }));
    expect(resultNoAge).toBe('Hello Bob');

    await expect(getFinalValue(tool.execute({ name: 123 } as any))).rejects.toThrow();
  });
});
