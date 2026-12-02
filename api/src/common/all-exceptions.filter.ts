import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';

export interface ErrorBody {
  statusCode: number;
  message: string | string[];
  error: string;
}

const NAMES: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
};

// Turns any error into one shape, { statusCode, message, error }, the same shape Nest already uses for
// validation errors. Known database errors become the right 4xx answer, and anything unexpected becomes a
// plain 500 whose details are logged on the server but never sent to the client.
export function toErrorBody(exception: unknown): ErrorBody {
  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    const response = exception.getResponse();
    if (typeof response === 'string') {
      return { statusCode: status, message: response, error: NAMES[status] ?? 'Error' };
    }
    const body = response as { message?: string | string[]; error?: string };
    return { statusCode: status, message: body.message ?? exception.message, error: body.error ?? NAMES[status] ?? 'Error' };
  }

  if (exception instanceof Prisma.PrismaClientKnownRequestError) {
    if (exception.code === 'P2002') return { statusCode: 409, message: 'That already exists', error: NAMES[409] };
    if (exception.code === 'P2003') return { statusCode: 409, message: 'Something else still depends on that', error: NAMES[409] };
    if (exception.code === 'P2025') return { statusCode: 404, message: 'Not found', error: NAMES[404] };
  }

  return { statusCode: 500, message: 'Something went wrong on our side. Please try again.', error: NAMES[500] };
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost) {
    const body = toErrorBody(exception);
    if (body.statusCode >= 500) {
      // The real cause stays in the server log.
      this.logger.error(exception instanceof Error ? (exception.stack ?? exception.message) : String(exception));
    }
    host.switchToHttp().getResponse().status(body.statusCode).json(body);
  }
}
