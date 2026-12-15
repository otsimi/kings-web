import {
  Injectable,
  inject
} from '@angular/core';

import {
  AuthRecoveryService,
  AuthenticationSession
} from './auth-recovery.service';

import { environment } from
  '../../../environments/environment';


// =============================================
// AUTHENTICATED FETCH OPTIONS
// =============================================

export interface AuthenticatedFetchOptions {

  readonly method?: 'GET' | 'POST' | 'PUT' |
    'PATCH' | 'DELETE' | 'HEAD';

  readonly headers?: HeadersInit;

  readonly body?: string;

  readonly signal?: AbortSignal;

  readonly timeoutMs?: number;

  readonly retryOnUnauthorized?: boolean;

}


// =============================================
// AUTHENTICATED FETCH ERROR
// =============================================

export class AuthenticatedFetchError extends Error {

  constructor(
    message: string,
    public readonly code:
      | 'UNTRUSTED_API_URL'
      | 'INVALID_REQUEST'
      | 'REQUEST_TIMEOUT'
      | 'REQUEST_CANCELLED'
      | 'NETWORK_ERROR'
  ) {

    super(message);

    this.name = 'AuthenticatedFetchError';

  }

}


// =============================================
// AUTHENTICATED FETCH SERVICE
// =============================================

@Injectable({
  providedIn: 'root'
})
export class AuthenticatedFetchService {

  private readonly authRecoveryService =
    inject(AuthRecoveryService);

  private readonly defaultTimeoutMs = 60000;


  // ===========================================
  // EXECUTE AUTHENTICATED REQUEST
  // ===========================================

  async request(
    url: string,
    options: AuthenticatedFetchOptions = {}
  ): Promise<Response> {

    const targetUrl =
      this.validateTrustedUrl(url);

    const method =
      options.method ?? 'GET';

    const timeoutMs =
      options.timeoutMs ?? this.defaultTimeoutMs;

    if (
      !Number.isFinite(timeoutMs) ||
      timeoutMs <= 0 ||
      timeoutMs > 120000
    ) {

      throw new AuthenticatedFetchError(
        'Invalid request timeout.',
        'INVALID_REQUEST'
      );

    }

    if (
      (method === 'GET' || method === 'HEAD') &&
      options.body !== undefined
    ) {

      throw new AuthenticatedFetchError(
        'This request method cannot contain a body.',
        'INVALID_REQUEST'
      );

    }

    const retryAllowed =
      this.canRetryRequest(
        targetUrl,
        method,
        options.retryOnUnauthorized
      );

    const controller = new AbortController();

    let timedOut = false;

    const cancelRequest = (): void => {

      controller.abort();

    };

    if (options.signal?.aborted) {

      cancelRequest();

    } else {

      options.signal?.addEventListener(
        'abort',
        cancelRequest,
        { once: true }
      );

    }

    const timeout = setTimeout(() => {

      timedOut = true;

      controller.abort();

    }, timeoutMs);


    try {

      this.assertNotAborted(controller.signal);


      // =======================================
      // CAPTURE CUSTOMER SESSION
      // =======================================

      const session = await this.awaitWithSignal(
        this.authRecoveryService.captureSession(),
        controller.signal
      );

      this.authRecoveryService
        .assertCurrentSession(session);


      // =======================================
      // RETRIEVE FIREBASE TOKEN
      // =======================================

      const token = await this.awaitWithSignal(
        this.authRecoveryService.getToken(session),
        controller.signal
      );


      // =======================================
      // FIRST REQUEST
      // =======================================

      const response = await this.executeRequest(
        targetUrl,
        options,
        session,
        token,
        controller.signal
      );


      // =======================================
      // RETURN NORMAL RESPONSE
      // =======================================

      if (
        response.status !== 401 ||
        !retryAllowed
      ) {

        return response;

      }


      // =======================================
      // AUTHENTICATION RECOVERY
      // =======================================

      this.authRecoveryService
        .assertCurrentSession(session);

      this.assertNotAborted(controller.signal);

      // Release the rejected response before retry.

      if (response.body) {

        void response.body.cancel().catch(() => {});

      }

      const refreshedToken =
        await this.awaitWithSignal(
          this.authRecoveryService.refreshToken(
            session
          ),
          controller.signal
        );

      this.authRecoveryService
        .assertCurrentSession(session);

      this.assertNotAborted(controller.signal);


      // =======================================
      // RETRY ONCE ONLY
      // =======================================

      return await this.executeRequest(
        targetUrl,
        options,
        session,
        refreshedToken,
        controller.signal
      );

    } catch (error) {

      if (timedOut) {

        throw new AuthenticatedFetchError(
          'The request timed out. Please try again.',
          'REQUEST_TIMEOUT'
        );

      }

      if (controller.signal.aborted) {

        throw new AuthenticatedFetchError(
          'The request was cancelled.',
          'REQUEST_CANCELLED'
        );

      }

      throw error;

    } finally {

      clearTimeout(timeout);

      options.signal?.removeEventListener(
        'abort',
        cancelRequest
      );

    }

  }


  // ===========================================
  // EXECUTE INDIVIDUAL FETCH REQUEST
  // ===========================================

  private async executeRequest(
    url: URL,
    options: AuthenticatedFetchOptions,
    session: AuthenticationSession,
    token: string,
    signal: AbortSignal
  ): Promise<Response> {

    this.authRecoveryService
      .assertCurrentSession(session);

    this.assertNotAborted(signal);

    const headers =
      new Headers(options.headers);

    headers.set(
      'Authorization',
      `Bearer ${token}`
    );

    headers.set(
      'Accept',
      'application/json'
    );

    if (
      options.body !== undefined &&
      !headers.has('Content-Type')
    ) {

      headers.set(
        'Content-Type',
        'application/json'
      );

    }

    let response: Response;

    try {

      response = await fetch(
        url.toString(),
        {
          method: options.method ?? 'GET',

          headers,

          body: options.body,

          signal,

          cache: 'no-store',

          credentials: 'omit',

          redirect: 'error'
        }
      );

    } catch {

      this.assertNotAborted(signal);

      this.authRecoveryService
        .assertCurrentSession(session);

      throw new AuthenticatedFetchError(
        'Unable to connect to the server. Please try again.',
        'NETWORK_ERROR'
      );

    }

    try {

      this.authRecoveryService
        .assertCurrentSession(session);

      this.assertNotAborted(signal);

    } catch (error) {

      if (response.body) {

        void response.body.cancel().catch(() => {});

      }

      throw error;

    }

    return response;

  }


  // ===========================================
  // CONTROL AUTOMATIC RETRY
  // ===========================================

  private canRetryRequest(
    url: URL,
    method: string,
    retryRequested?: boolean
  ): boolean {

    // Automatic retry must be explicitly enabled.

    if (retryRequested !== true) {

      return false;

    }

    // Read-only requests can be retried.

    if (
      method === 'GET' ||
      method === 'HEAD'
    ) {

      return true;

    }

    // Payment verification is idempotent.
    // The original reference and body are preserved.

    return (

      method === 'POST' &&

      url.pathname === '/api/payments/verify'

    );

  }


  // ===========================================
  // TRUSTED BACKEND URL VALIDATION
  // ===========================================

  private validateTrustedUrl(
    requestUrl: string
  ): URL {

    try {

      const target = new URL(requestUrl);

      const trustedUrls = [

        environment.apiBaseUrl,

        environment.payment.apiBaseUrl

      ];

      const isLocalDevelopment =

        !environment.production &&

        target.protocol === 'http:' &&

        (
          target.hostname === 'localhost' ||
          target.hostname === '127.0.0.1'
        );

      if (

        target.protocol !== 'https:' &&
        !isLocalDevelopment

      ) {

        throw new Error('Invalid protocol');

      }

      if (

        target.username ||
        target.password ||
        target.hash

      ) {

        throw new Error('Invalid URL');

      }

      const trusted = trustedUrls.some(
        configuredUrl => {

          const base = new URL(configuredUrl);

          const basePath =
            base.pathname.replace(/\/+$/, '');

          return (

            target.origin === base.origin &&

            (
              target.pathname === basePath ||

              target.pathname.startsWith(
                `${basePath}/`
              )
            )

          );

        }
      );

      if (!trusted) {

        throw new Error('Untrusted origin');

      }

      return target;

    } catch {

      throw new AuthenticatedFetchError(
        'The requested API URL is not trusted.',
        'UNTRUSTED_API_URL'
      );

    }

  }


  // ===========================================
  // REQUEST CANCELLATION
  // ===========================================

  private assertNotAborted(
    signal: AbortSignal
  ): void {

    if (signal.aborted) {

      throw new AuthenticatedFetchError(
        'The request was cancelled.',
        'REQUEST_CANCELLED'
      );

    }

  }


  // ===========================================
  // ABORTABLE ASYNCHRONOUS OPERATION
  // ===========================================

  private awaitWithSignal<T>(
    operation: Promise<T>,
    signal: AbortSignal
  ): Promise<T> {

    return new Promise<T>((resolve, reject) => {

      const cleanup = (): void => {

        signal.removeEventListener(
          'abort',
          onAbort
        );

      };

      const onAbort = (): void => {

        cleanup();

        reject(
          new AuthenticatedFetchError(
            'The request was cancelled.',
            'REQUEST_CANCELLED'
          )
        );

      };

      signal.addEventListener(
        'abort',
        onAbort,
        { once: true }
      );

      operation.then(

        value => {

          cleanup();

          if (signal.aborted) {

            onAbort();

          } else {

            resolve(value);

          }

        },

        error => {

          cleanup();

          reject(error);

        }

      );

      if (signal.aborted) {

        onAbort();

      }

    });

  }

}
