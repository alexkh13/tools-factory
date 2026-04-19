import { createZodTool, ToolRegistry } from '../src/index.js';
import { z } from 'zod';

// 1. Define tools for a local file system MCP server
const readFileTool = createZodTool({
  name: 'read_file',
  description: 'Reads the content of a file from the local filesystem',
  schema: z.object({
    path: z.string().describe('The path to the file to read'),
  }),
}, async ({ path }) => {
  // In a real MCP server, you'd use fs.promises.readFile
  return { content: `Content of file at ${path}`, path };
});

const listDirTool = createZodTool({
  name: 'list_directory',
  description: 'Lists files in a directory',
  schema: z.object({
    path: z.string().default('.'),
  }),
}, async ({ path }) => {
  return { files: ['file1.txt', 'file2.js'], directory: path };
});

// 2. Registry
const registry = new ToolRegistry();
registry.register(readFileTool);
registry.register(listDirTool);

// 3. Example of an MCP Request Handler
async function handleMCPCall(request: { method: string; params: { name: string; arguments: any } }) {
  if (request.method === 'tools/call') {
    const { name, arguments: args } = request.params;
    try {
      const result = await registry.execute(name, args);
      return { content: [{ type: 'text', text: JSON.stringify(result) }] };
    } catch (error: any) {
      return { isError: true, content: [{ type: 'text', text: error.message }] };
    }
  }
}

// 4. Example of providing tool definitions to MCP client
const mcpTools = registry.getAllTools().map(t => ({
  name: t.definition.name,
  description: t.definition.description,
  inputSchema: t.definition.parameters,
}));

console.log('MCP Tool Definitions:', JSON.stringify(mcpTools, null, 2));
