import { z } from 'zod';

export type ToolProgress = {
  type: 'thinking' | 'progress' | 'error' | 'debug';
  message: string;
  data?: any;
};

export interface ToolDefinition<P = any> {
  name: string;
  description: string;
  parameters: P;
}

export type ToolExecuteResult<R> = Promise<R> | AsyncGenerator<ToolProgress | R, R, void>;

export interface Tool<P = any, R = any> {
  definition: ToolDefinition<P>;
  execute: (params: P) => ToolExecuteResult<R>;
}

export interface ZodToolDefinition<S extends z.ZodTypeAny = z.ZodTypeAny> {
  name: string;
  description: string;
  schema: S;
}

export interface ZodTool<S extends z.ZodTypeAny = z.ZodTypeAny, R = any> extends Tool<z.infer<S>, R> {
  zodDefinition: ZodToolDefinition<S>;
}

export type MiddlewareContext = {
  toolName: string;
  registry?: any;
};

export type InputMiddleware<P = any> = (
  params: P,
  context: MiddlewareContext
) => Promise<P> | AsyncGenerator<ToolProgress, P, void>;

export type OutputMiddleware<R = any> = (
  result: R,
  context: MiddlewareContext
) => Promise<R> | AsyncGenerator<ToolProgress, R, void>;

export interface MiddlewareStore {
  input: InputMiddleware[];
  output: OutputMiddleware[];
}
