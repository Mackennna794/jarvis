import type { Context } from 'hono';
import { HTTPException } from 'hono/http-exception';

export function handleApiError(err: Error, c: Context): Response {
  const requestId = c.get('requestId') as string | undefined;

  if (err instanceof HTTPException) {
    return c.json(
      {
        error: {
          code: `HTTP_${err.status}`,
          message: err.message,
          requestId
        }
      },
      err.status
    );
  }

  console.error(
    JSON.stringify({
      level: 'error',
      msg: 'unhandled_api_error',
      requestId,
      name: err.name,
      message: err.message
    })
  );

  return c.json(
    {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected server error occurred.',
        requestId
      }
    },
    500
  );
}
