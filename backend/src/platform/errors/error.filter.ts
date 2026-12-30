import { type ArgumentsHost, Catch, type ExceptionFilter, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AppError } from './app-error.js';

const STANDARD: Record<number, [code: string, message: string]> = {
  400: ['BAD_REQUEST', 'The request could not be understood.'],
  401: ['NOT_SIGNED_IN', 'Sign in to continue.'],
  403: ['NOT_ALLOWED', 'You do not have access to this action.'],
  404: ['NOT_FOUND', 'This item is not available.'],
  405: ['METHOD_NOT_ALLOWED', 'This action is not supported here.'],
  413: ['TOO_LARGE', 'The request is too large.'],
  415: ['UNSUPPORTED_FORMAT', 'Send the request as JSON.'],
};

function statusOf(error: unknown): number {
  if (typeof error !== 'object' || error === null) return 500;
  const status = 'status' in error ? error.status : undefined;
  return typeof status === 'number' && status >= 400 && status < 600 ? status : 500;
}

/** Turns every failure into one format. Details go to the log only. */
@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly log = new Logger('Errors');

  catch(error: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const request = host.switchToHttp().getRequest<Request>();
    const traceId = String(response.locals.traceId ?? '');
    const status = statusOf(error);
    if (status >= 500 && !(error instanceof AppError)) {
      const detail = error instanceof Error ? error.stack : 'unknown failure';
      this.log.error(`[${traceId}] ${request.method} ${request.path} failed: ${detail}`);
    }
    if (response.headersSent) {
      response.end();
      return;
    }
    const [code, message] = STANDARD[status] ?? [
      status >= 500 ? 'SERVER_ERROR' : 'REQUEST_REFUSED',
      status >= 500 ? 'Something went wrong. Try again.' : 'The request was refused.',
    ];
    response
      .status(status)
      .json(
        error instanceof AppError
          ? { code: error.code, message: error.message, fieldErrors: error.fieldErrors, traceId }
          : { code, message, fieldErrors: [], traceId },
      );
  }
}
