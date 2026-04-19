import { createZodTool, ToolRegistry, toVercelTools } from '../src/index.js';
import { z } from 'zod';
// import { generateText } from 'ai'; // Hypothetical usage

// 1. Define real-world tools
const taskTool = createZodTool({
  name: 'create_task',
  description: 'Creates a new task in the project management system',
  schema: z.object({
    title: z.string().describe('The title of the task'),
    priority: z.enum(['low', 'medium', 'high']).default('medium'),
    dueDate: z.string().optional().describe('ISO date string'),
  }),
}, async (params) => {
  console.log('Creating task:', params);
  return { id: 'task_123', ...params, status: 'created' };
});

const userTool = createZodTool({
  name: 'get_user_info',
  description: 'Retrieves information about a user by their username',
  schema: z.object({
    username: z.string(),
  }),
}, async ({ username }) => {
  return { id: 'user_456', username, role: 'developer', team: 'frontend' };
});

// 2. Register tools
const registry = new ToolRegistry();
registry.register(taskTool);
registry.register(userTool);

// 3. Convert for Vercel AI SDK
const vercelTools = toVercelTools(registry.getAllTools());

console.log('Converted Tools for Vercel AI SDK:', JSON.stringify(vercelTools, null, 2));

/*
// 4. Usage with Vercel AI SDK
const result = await generateText({
  model: someModel,
  tools: vercelTools,
  prompt: 'Create a high priority task for @jdoe to "Fix the auth bug" by tomorrow',
});
*/
