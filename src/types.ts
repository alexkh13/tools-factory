import { z } from 'zod';

export interface ToolDefinition<P = any> {
  name: string;
  description: string;
  parameters: P;
}

export interface Tool<P = any, R = any> {
  definition: ToolDefinition<P>;
  execute: (params: P) => Promise<R>;
}

export interface ZodToolDefinition<S extends z.ZodTypeAny = z.ZodTypeAny> {
  name: string;
  description: string;
  schema: S;
}

export interface ZodTool<S extends z.ZodTypeAny = z.ZodTypeAny, R = any> extends Tool<z.infer<S>, R> {
  zodDefinition: ZodToolDefinition<S>;
}
