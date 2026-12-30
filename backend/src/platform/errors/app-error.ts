export interface FieldError {
  field: string;
  message: string;
}

/** A failure that is safe to explain to the user. Anything else becomes a general message. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fieldErrors: FieldError[] = [],
  ) {
    super(message);
    this.name = 'AppError';
  }

  static invalid(fieldErrors: FieldError[]) {
    return new AppError(400, 'VALIDATION_FAILED', 'Check the highlighted fields.', fieldErrors);
  }

  static notSignedIn() {
    return new AppError(401, 'NOT_SIGNED_IN', 'Sign in to continue.');
  }

  static notAllowed() {
    return new AppError(403, 'NOT_ALLOWED', 'You do not have access to this action.');
  }

  static notFound() {
    return new AppError(404, 'NOT_FOUND', 'This item is not available.');
  }
}
