import { describe, it, expect } from 'vitest';
import { ToolRegistry } from '../src/registry.js';
import { createTool } from '../src/factory.js';

describe('ToolRegistry', () => {
  it('should register and execute tools', async () => {
    const registry = new ToolRegistry();
    const tool = createTool(
      { name: 'test', description: 'test tool', parameters: {} },
      async () => 'success'
    );

    registry.register(tool);
    expect(registry.getTool('test')).toBe(tool);

    const result = await registry.execute('test', {});
    expect(result).toBe('success');
  });

  it('should throw error for unknown tool', async () => {
    const registry = new ToolRegistry();
    await expect(registry.execute('unknown', {})).rejects.toThrow('Tool not found: unknown');
  });

  it('should return all definitions', () => {
    const registry = new ToolRegistry();
    const tool1 = createTool(
      { name: 'tool1', description: 'desc1', parameters: {} },
      async () => {}
    );
    const tool2 = createTool(
      { name: 'tool2', description: 'desc2', parameters: {} },
      async () => {}
    );

    registry.register(tool1);
    registry.register(tool2);

    const definitions = registry.getDefinitions();
    expect(definitions).toHaveLength(2);
    expect(definitions[0].name).toBe('tool1');
    expect(definitions[1].name).toBe('tool2');
  });
});
