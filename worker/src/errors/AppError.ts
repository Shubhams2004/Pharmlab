export class AppError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Record<string, unknown>;
  public readonly expose: boolean;

  constructor(
    status: number,
    code: string,
    message: string,
    options?: {
      details?: Record<string, unknown>;
      expose?: boolean;
      cause?: unknown;
    }
  ) {
    super(message, options?.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = this.constructor.name;
    this.status = status;
    this.code = code;
    this.details = options?.details;
    this.expose = options?.expose ?? status < 500;
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'Invalid request payload.', details?: Record<string, unknown>) {
    super(400, 'BAD_REQUEST', message, { details, expose: true });
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required.') {
    super(401, 'UNAUTHORIZED', message, { expose: true });
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to access this resource.') {
    super(403, 'FORBIDDEN', message, { expose: true });
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Requested resource was not found.') {
    super(404, 'NOT_FOUND', message, { expose: true });
  }
}

export class MethodNotAllowedError extends AppError {
  constructor(method: string, allowed: string[]) {
    super(405, 'METHOD_NOT_ALLOWED', `Method ${method} is not allowed on this route.`, {
      details: { allowedMethods: allowed },
      expose: true,
    });
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource conflict detected.') {
    super(409, 'CONFLICT', message, { expose: true });
  }
}

export class PayloadTooLargeError extends AppError {
  constructor(maxBytes: number) {
    super(413, 'PAYLOAD_TOO_LARGE', `Request payload exceeds maximum allowed size of ${maxBytes} bytes.`, {
      details: { maxBytes },
      expose: true,
    });
  }
}

export class UnsupportedMediaTypeError extends AppError {
  constructor(message = 'Unsupported content type.') {
    super(415, 'UNSUPPORTED_MEDIA_TYPE', message, { expose: true });
  }
}

export class RateLimitError extends AppError {
  public readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds: number) {
    super(429, 'RATE_LIMIT_EXCEEDED', 'Too many requests. Please retry after a short delay.', {
      details: { retryAfterSeconds },
      expose: true,
    });
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(code: string, message: string, details?: Record<string, unknown>) {
    super(503, code, message, { details, expose: true });
  }
}
