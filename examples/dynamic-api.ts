import { createZodTool, ToolRegistry } from '../src/index.js';
import { z } from 'zod';

// Imagine fetching this from a database or a remote configuration
const dynamicToolsConfig = [
  {
    name: 'search_database',
    description: 'Searches the product database',
    schema: z.object({
      query: z.string(),
      category: z.string().optional(),
    }),
    endpoint: 'https://api.example.com/search'
  },
  {
    name: 'send_email',
    description: 'Sends an email notification',
    schema: z.object({
      to: z.string().email(),
      subject: z.string(),
      body: z.string(),
    }),
    endpoint: 'https://api.example.com/email'
  }
];

const registry = new ToolRegistry();

dynamicToolsConfig.forEach(config => {
  const tool = createZodTool({
    name: config.name,
    description: config.description,
    schema: config.schema,
  }, async (params) => {
    console.log(`Calling ${config.endpoint} with:`, params);
    // return fetch(config.endpoint, { method: 'POST', body: JSON.stringify(params) });
    return { status: 'success', data: `Result from ${config.name}` };
  });
  
  registry.register(tool);
});

console.log('Registered dynamic tools:', registry.getDefinitions().map(d => d.name));
