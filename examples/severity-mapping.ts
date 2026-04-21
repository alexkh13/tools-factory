import { createSmartTool, ToolRegistry } from '../src/index.js';

// 1. Define SDL with custom field that we'll transform
const sdl = `
  type Query {
    incidents: [Incident]
  }

  type Incident {
    id: ID!
    description: String
    level: Int
    severity: String # This field will be transformed from level
  }
`;

// 2. Mock Data and Resolvers
const mockIncidents = [
  { id: '1', description: 'Server down', level: 5 },
  { id: '2', description: 'Typo in docs', level: 1 },
];

const resolvers = {
  incidents: () => mockIncidents.map(incident => ({
    ...incident,
    // Severity is a property, but we can make it a function for dynamic resolution if we want,
    // or just calculate it here since we are mapping.
    severity: (() => {
      const levels: Record<number, string> = {
        5: 'CRITICAL',
        4: 'HIGH',
        3: 'MEDIUM',
        2: 'LOW',
        1: 'INFO',
      };
      return levels[incident.level] || 'UNKNOWN';
    })()
  })),
};

// 3. Simple Mock Translator
const translator = async function* (prompt: string) {
  if (prompt.includes('incidents')) {
    return { query: 'query { incidents { description level severity } }' };
  }
  return { query: 'query { __typename }' };
};

// 4. Create and use the Smart Tool
const smartTool = createSmartTool({
  name: 'incident_reporter',
  description: 'Reports system incidents with severity mapping',
  sdl,
  resolvers,
  translator,
});

const registry = new ToolRegistry();
registry.register(smartTool);

console.log('--- Executing Smart Tool with Natural Language ---');
const stream = registry.executeStream('incident_reporter', 'List all incidents');

for await (const chunk of stream) {
  if (chunk.type) {
    console.log(`[${chunk.type.toUpperCase()}] ${chunk.message}`);
  } else {
    console.log('Result:', JSON.stringify(chunk, null, 2));
  }
}
