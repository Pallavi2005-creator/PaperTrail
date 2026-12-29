/** An error whose message is safe to send to the browser. `code` lets the client tell errors apart. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
