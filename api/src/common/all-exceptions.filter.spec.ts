import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AllExceptionsFilter, toErrorBody } from './all-exceptions.filter';

const dbError = (code: string) => new Prisma.PrismaClientKnownRequestError('db message with secret details', { code, clientVersion: 'test' });

describe('toErrorBody', () => {
  it('keeps the status and message of an error thrown on purpose', () => {
    expect(toErrorBody(new NotFoundException('Book 9 not found'))).toEqual({
      statusCode: 404,
      message: 'Book 9 not found',
      error: 'Not Found',
    });
    expect(toErrorBody(new ConflictException('Already there')).statusCode).toBe(409);
  });

  it('keeps the list of messages from a validation error', () => {
    const body = toErrorBody(new BadRequestException(['rating must not be greater than 5', 'comment must be a string']));
    expect(body.statusCode).toBe(400);
    expect(body.message).toEqual(['rating must not be greater than 5', 'comment must be a string']);
  });

  it('turns known database errors into 409 and 404, without the database wording', () => {
    expect(toErrorBody(dbError('P2002'))).toEqual({ statusCode: 409, message: 'That already exists', error: 'Conflict' });
    expect(toErrorBody(dbError('P2003')).statusCode).toBe(409);
    expect(toErrorBody(dbError('P2025'))).toEqual({ statusCode: 404, message: 'Not found', error: 'Not Found' });
  });

  it('hides the details of anything unexpected behind a plain 500', () => {
    const body = toErrorBody(new Error('password authentication failed for user "postgres"'));
    expect(body.statusCode).toBe(500);
    expect(body.message).toBe('Something went wrong on our side. Please try again.');
    expect(JSON.stringify(body)).not.toContain('postgres');
    expect(toErrorBody(dbError('P1001')).statusCode).toBe(500);
    expect(toErrorBody('a string').statusCode).toBe(500);
  });
});

describe('AllExceptionsFilter', () => {
  it('writes the status and the body to the response', () => {
    const sent: { status?: number; body?: unknown } = {};
    const response = {
      status: (code: number) => {
        sent.status = code;
        return response;
      },
      json: (body: unknown) => {
        sent.body = body;
      },
    };
    const host = { switchToHttp: () => ({ getResponse: () => response }) };
    new AllExceptionsFilter().catch(new NotFoundException('Nope'), host as never);
    expect(sent.status).toBe(404);
    expect(sent.body).toEqual({ statusCode: 404, message: 'Nope', error: 'Not Found' });
  });
});
