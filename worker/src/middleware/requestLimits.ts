import { BadRequestError, PayloadTooLargeError, UnsupportedMediaTypeError } from '../errors/AppError';

export async function readBoundedBodyBytes(request: Request, maxBytes: number): Promise<Uint8Array> {
  const contentLengthHeader = request.headers.get('Content-Length');
  if (contentLengthHeader) {
    const declaredLength = Number.parseInt(contentLengthHeader, 10);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      throw new PayloadTooLargeError(maxBytes);
    }
  }

  if (!request.body) {
    return new Uint8Array(0);
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel().catch(() => undefined);
      throw new PayloadTooLargeError(maxBytes);
    }
    chunks.push(value);
  }

  const result = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
}

export async function readBoundedJsonBody<T = Record<string, unknown>>(
  request: Request,
  maxBytes: number
): Promise<T> {
  const contentType = request.headers.get('Content-Type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new UnsupportedMediaTypeError('Content-Type must be application/json.');
  }

  const bytes = await readBoundedBodyBytes(request, maxBytes);
  if (bytes.byteLength === 0) {
    throw new BadRequestError('Request JSON body cannot be empty.');
  }

  const text = new TextDecoder().decode(bytes);
  try {
    const parsed: unknown = JSON.parse(text);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new BadRequestError('Request body must be a JSON object.');
    }
    return parsed as T;
  } catch (err) {
    if (err instanceof BadRequestError) throw err;
    throw new BadRequestError('Malformed JSON payload.');
  }
}

export async function readBoundedMultipartFormData(
  request: Request,
  maxBytes: number
): Promise<FormData> {
  const contentType = request.headers.get('Content-Type') ?? '';
  if (!contentType.toLowerCase().includes('multipart/form-data')) {
    throw new UnsupportedMediaTypeError('Content-Type must be multipart/form-data.');
  }

  const contentLengthHeader = request.headers.get('Content-Length');
  if (contentLengthHeader) {
    const declaredLength = Number.parseInt(contentLengthHeader, 10);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes + 65536) {
      throw new PayloadTooLargeError(maxBytes);
    }
  }

  try {
    return await request.formData();
  } catch {
    throw new BadRequestError('Malformed multipart/form-data upload payload.');
  }
}

