import type { Tool, ToolProgress, InputMiddleware, OutputMiddleware, MiddlewareContext } from './types.js';
import { runInputMiddleware, runOutputMiddleware } from './middleware/runner.js';

export class ToolRegistry {
  private tools: Map<string, Tool> = new Map();
  private globalInputMiddleware: InputMiddleware[] = [];
  private globalOutputMiddleware: OutputMiddleware[] = [];

  register(tool: Tool) {
    this.tools.set(tool.definition.name, tool);
  }

  useInput(middleware: InputMiddleware) {
    this.globalInputMiddleware.push(middleware);
  }

  useOutput(middleware: OutputMiddleware) {
    this.globalOutputMiddleware.push(middleware);
  }

  getTool(name: string): Tool | undefined {
    return this.tools.get(name);
  }

  getAllTools(): Tool[] {
    return Array.from(this.tools.values());
  }

  getDefinitions(): any[] {
    return this.getAllTools().map((t) => t.definition);
  }

  async execute(name: string, params: any): Promise<any> {
    const stream = this.executeStream(name, params);
    let lastValue: any;
    for await (const chunk of stream) {
      if (chunk && typeof chunk === 'object' && 'type' in chunk && ['thinking', 'progress', 'error', 'debug'].includes(chunk.type)) {
        continue;
      }
      lastValue = chunk;
    }
    return lastValue;
  }

  async* executeStream(name: string, params: any): AsyncGenerator<ToolProgress | any, any, void> {
    const tool = this.getTool(name);
    if (!tool) {
      throw new Error(`Tool not found: ${name}`);
    }

    const context: MiddlewareContext = {
      toolName: name,
      registry: this,
    };

    // 1. Global Input Middleware
    let currentParams = params;
    const inputGen = runInputMiddleware(this.globalInputMiddleware, params, context);
    let nextInput = await inputGen.next();
    while (!nextInput.done) {
      yield nextInput.value;
      nextInput = await inputGen.next();
    }
    currentParams = nextInput.value;

    // 2. Execute Tool
    const executionResult = tool.execute(currentParams);
    let toolResult: any;

    if (executionResult instanceof Promise) {
      toolResult = await executionResult;
    } else {
      // It's an AsyncGenerator
      let next = await executionResult.next();
      while (!next.done) {
        yield next.value;
        next = await executionResult.next();
      }
      toolResult = next.value;
    }

    // 3. Global Output Middleware
    let finalResult = toolResult;
    const outputGen = runOutputMiddleware(this.globalOutputMiddleware, toolResult, context);
    let nextOutput = await outputGen.next();
    while (!nextOutput.done) {
      yield nextOutput.value;
      nextOutput = await outputGen.next();
    }
    finalResult = nextOutput.value;

    yield finalResult; // Yield the final result so execute() can find it
    return finalResult;
  }
}
