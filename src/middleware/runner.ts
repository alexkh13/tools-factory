import type { ToolProgress, MiddlewareContext, InputMiddleware, OutputMiddleware } from '../types.js';

export async function* runInputMiddleware<P>(
  middlewares: InputMiddleware<P>[],
  initialParams: P,
  context: MiddlewareContext
): AsyncGenerator<ToolProgress, P, void> {
  let currentParams = initialParams;
  for (const mw of middlewares) {
    const result = mw(currentParams, context);
    if (result instanceof Promise) {
      currentParams = await result;
    } else {
      // It's a generator
      let next = await result.next();
      while (!next.done) {
        yield next.value as ToolProgress;
        next = await result.next();
      }
      currentParams = next.value as P;
    }
  }
  return currentParams;
}

export async function* runOutputMiddleware<R>(
  middlewares: OutputMiddleware<R>[],
  initialResult: R,
  context: MiddlewareContext
): AsyncGenerator<ToolProgress, R, void> {
  let currentResult = initialResult;
  for (const mw of middlewares) {
    const result = mw(currentResult, context);
    if (result instanceof Promise) {
      currentResult = await result;
    } else {
      let next = await result.next();
      while (!next.done) {
        yield next.value as ToolProgress;
        next = await result.next();
      }
      currentResult = next.value as R;
    }
  }
  return currentResult;
}
