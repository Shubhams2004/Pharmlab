import { createWorkerHandler } from './app';
import type { Env } from './types/env';

const handler = createWorkerHandler();

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    return handler.fetch(request, env);
  },
} satisfies ExportedHandler<Env>;
