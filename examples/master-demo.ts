import { createSmartTool, ToolRegistry } from '../src/index.js';

/**
 * 1. CLOUD RESOURCE MANAGER SDL
 * We define a virtual schema that maps to our underlying "Cloud API".
 * Note the 'cost' field which doesn't exist in raw data but is resolved dynamically.
 */
const sdl = `
  type Query {
    resources(type: String): [Resource]
  }

  type Resource {
    id: ID!
    name: String!
    status: String!
    type: String!
    region: String!
    hourlyRate: Float
    cost(hours: Int!): Float # Computed field
  }
`;

/**
 * 2. MOCK DATA & RESOLVERS
 */
const mockResources = [
  { id: 'vm-01', name: 'Web Server', status: 'RUNNING', type: 'instance', region: 'us-east-1', hourlyRate: 0.15 },
  { id: 'db-01', name: 'Production DB', status: 'RUNNING', type: 'database', region: 'us-west-2', hourlyRate: 0.45 },
  { id: 'st-01', name: 'Assets Bucket', status: 'ACTIVE', type: 'storage', region: 'eu-central-1', hourlyRate: 0.02 },
];

const resolvers = {
  resources: ({ type }: { type?: string }) => {
    const data = type ? mockResources.filter(r => r.type === type) : mockResources;
    return data.map(r => ({
      ...r,
      // Dynamic Resolver for computed field
      cost: ({ hours }: { hours: number }) => (r.hourlyRate * hours).toFixed(2),
    }));
  }
};

/**
 * 3. MOCK TRANSLATOR (Prompt -> GQL)
 * In a real app, this would call OpenAI/Gemini to generate the query.
 */
const translator = async function* (prompt: string) {
  yield { type: 'thinking', message: 'Analyzing cloud architecture...' };
  
  if (prompt.toLowerCase().includes('database')) {
    return { 
      query: 'query { resources(type: "database") { id name status cost(hours: 720) } }' 
    };
  }
  
  return { 
    query: 'query { resources { id name status region } }' 
  };
};

/**
 * 4. SETUP REGISTRY & GLOBAL MIDDLEWARE
 */
const registry = new ToolRegistry();

// Input Middleware: Sanitize or Log inputs
registry.useInput(async function* (params, { toolName }) {
  yield { type: 'debug', message: `Pre-processing input for ${toolName}` };
  return typeof params === 'string' ? params.trim() : params;
});

// Output Middleware: Global result enrichment or Audit logging
registry.useOutput(async function* (result) {
  yield { type: 'thinking', message: 'Finalizing report...' };
  return {
    ...result,
    _metadata: { timestamp: new Date().toISOString(), count: Array.isArray(result.resources) ? result.resources.length : 1 }
  };
});

/**
 * 5. REGISTER AND EXECUTE
 */
const cloudTool = createSmartTool({
  name: 'cloud_manager',
  description: 'Manage and query cloud resources using natural language',
  sdl,
  resolvers,
  translator,
});

registry.register(cloudTool);

async function runDemo() {
  console.log('--- MASTER DEMO: NATURAL LANGUAGE CLOUD QUERY ---');
  const prompt = 'Show me my databases and their monthly cost (720 hours)';
  
  const stream = registry.executeStream('cloud_manager', prompt);

  for await (const chunk of stream) {
    if (chunk && chunk.type) {
      const icon = { thinking: '🤔', progress: '✅', error: '❌', debug: '🔍' }[chunk.type as keyof typeof icon] || '•';
      console.log(`${icon} [${chunk.type.toUpperCase()}] ${chunk.message}`);
      if (chunk.data) console.log('   Data:', JSON.stringify(chunk.data));
    } else {
      console.log('\n🏆 FINAL RESULT:', JSON.stringify(chunk, null, 2));
    }
  }
}

runDemo().catch(console.error);
