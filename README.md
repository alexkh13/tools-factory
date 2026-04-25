# tools-factory

A simple utility to create generic tool definitions for LLMs.

## Installation

```bash
npm install tools-factory zod
```

## Usage

### Defining a Tool with Zod

```typescript
import { createZodTool } from 'tools-factory';
import { z } from 'zod';

const weatherTool = createZodTool({
  name: 'get_weather',
  description: 'Gets the weather for a given city',
  schema: z.object({
    city: z.string().describe('The city to get the weather for'),
    unit: z.enum(['celsius', 'fahrenheit']).optional().default('celsius'),
  }),
}, async ({ city, unit }) => {
  // Implementation
  return `The weather in ${city} is 20 ${unit}`;
});
```

### Using Tool Registry

```typescript
import { ToolRegistry } from 'tools-factory';

const registry = new ToolRegistry();
registry.register(weatherTool);

// Execute tool
const result = await registry.execute('get_weather', { city: 'London' });
```

### Converting to LLM Formats

```typescript
import { toOpenAITools, toGeminiFunctionDeclarations, toVercelTools } from 'tools-factory';

const openaiTools = toOpenAITools(registry.getAllTools());
const geminiTools = toGeminiFunctionDeclarations(registry.getAllTools());
const vercelTools = toVercelTools(registry.getAllTools());
```

## Real World Examples

### Vercel AI SDK Integration
Seamlessly integrate your tools with the Vercel AI SDK for building intelligent chatbots and agents.

```typescript
import { generateText } from 'ai';
import { openai } from '@ai-sdk/openai';
import { createZodTool, ToolRegistry, toVercelTools } from 'tools-factory';
import { z } from 'zod';

const registry = new ToolRegistry();

registry.register(createZodTool({
  name: 'get_weather',
  description: 'Gets the weather for a city',
  schema: z.object({ city: z.string() }),
}, async ({ city }) => ({ temperature: 22, unit: 'celsius' })));

const { text } = await generateText({
  model: openai('gpt-4o'),
  tools: toVercelTools(registry.getAllTools()),
  prompt: 'What is the weather in Paris?',
});
```

### Model Context Protocol (MCP) Server
Build standardized tool servers that can be consumed by any MCP-compatible client (like Claude Desktop).

```typescript
import { ToolRegistry } from 'tools-factory';

const registry = new ToolRegistry();
// ... register tools ...

// Expose definitions for MCP
const mcpTools = registry.getAllTools().map(t => ({
  name: t.definition.name,
  description: t.definition.description,
  inputSchema: t.definition.parameters,
}));
```

### Dynamic Tool Generation
Generate tools at runtime from database configurations or remote API specs.

```typescript
const configs = await fetchConfigFromDB();
configs.forEach(conf => {
  registry.register(createZodTool({
    name: conf.name,
    description: conf.desc,
    schema: conf.zodSchema,
  }, async (args) => callApi(conf.url, args)));
});
```

## Advanced Features: Middleware & Smart Tools

You can build sophisticated "Smart Tools" that map natural language prompts to structured data using GraphQL and observable middleware.

```typescript
import { createSmartTool, ToolRegistry } from 'tools-factory';

const registry = new ToolRegistry();

// 1. Global Observability Middleware
registry.useOutput(async function* (result) {
  yield { type: 'thinking', message: 'Enriching data...' };
  return { ...result, processedAt: new Date() };
});

// 2. Define a Smart Tool with GraphQL Mapping
const smartTool = createSmartTool({
  name: 'inventory_manager',
  sdl: 'type Query { items: [Item] } type Item { id: ID! name: String }',
  resolvers: { items: () => [{ id: '1', name: 'Laptop' }] },
  translator: async function* (prompt) {
    // Translate prompt to GraphQL query...
    return { query: '{ items { name } }' };
  }
});

registry.register(smartTool);

// 3. Observable Execution
const stream = registry.executeStream('inventory_manager', 'Show inventory');
for await (const chunk of stream) {
  if (chunk.type) console.log(`[${chunk.type}] ${chunk.message}`);
  else console.log('Final Result:', chunk);
}
```

## License

ISC
