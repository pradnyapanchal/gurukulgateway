/** Throw this from controllers to send a clean JSON error with a status code. */
export class AppError extends Error {
  constructor(public readonly status: number, message: string, public readonly details?: unknown) {
    super(message)
  }
}
