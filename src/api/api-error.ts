export type ApiErrorKind =
  /** The request never produced a response (offline, server down, DNS…). */
  | 'network'
  /** The server did not answer within the time limit. */
  | 'timeout'
  /** The server answered with a non-2xx status. */
  | 'http'
  /** The server answered 2xx but the body did not match the service contract. */
  | 'invalid-response';

type ApiErrorOptions = {
  kind: ApiErrorKind;
  message: string;
  status?: number;
  code?: string;
};

/** The single error type the data layer throws, so the UI never inspects raw fetch errors. */
export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;
  /** Error code from the service contract, e.g. `FLIGHTS_UNAVAILABLE`. */
  readonly code?: string;

  constructor({ kind, message, status, code }: ApiErrorOptions) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.code = code;
  }
}

/**
 * Turns any thrown value into a message that is safe to show to the user.
 * The wording is chosen here; text coming from the server or from an exception is
 * never displayed, so internal details cannot leak into the interface.
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.kind === 'network') {
      return 'Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.';
    }
    if (error.kind === 'timeout') {
      return 'Sunucu zamanında yanıt vermedi. Lütfen tekrar dene.';
    }
    if (error.code === 'FLIGHT_NOT_FOUND') {
      return 'Bu uçuş artık bulunamıyor.';
    }
    return 'Uçuşlar yüklenemedi. Lütfen tekrar dene.';
  }
  return 'Beklenmeyen bir hata oluştu. Lütfen tekrar dene.';
}
