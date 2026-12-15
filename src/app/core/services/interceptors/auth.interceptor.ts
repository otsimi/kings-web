import { inject } from '@angular/core';

import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpEvent,
} from '@angular/common/http';

import {
  Observable,
  defer,
  from,
  switchMap,
  catchError,
  throwError,
  tap,
} from 'rxjs';

import {
  AuthRecoveryService,
  AuthRecoveryError,
} from '../auth-recovery.service';

import {
  SKIP_AUTH,
  RETRY_ON_UNAUTHORIZED,
} from '../tokens/http-context.tokens';

import { environment } from '../../../../environments/environment';

// ===========================================
// TRUSTED BACKEND URL VALIDATION
// ===========================================

function isBackendRequest(requestUrl: string): boolean {
  try {
    const target = new URL(requestUrl);

    const trustedUrls = [
      environment.apiBaseUrl,
      environment.payment.apiBaseUrl,
    ];

    const isLocalDevelopment =
      !environment.production &&
      target.protocol === 'http:' &&
      (target.hostname === 'localhost' || target.hostname === '127.0.0.1');

    if (target.protocol !== 'https:' && !isLocalDevelopment) {
      return false;
    }

    if (target.username || target.password || target.hash) {
      return false;
    }

    return trustedUrls.some((configuredUrl) => {
      const base = new URL(configuredUrl);

      const basePath = base.pathname.replace(/\/+$/, '');

      return (
        target.origin === base.origin &&
        (target.pathname === basePath ||
          target.pathname.startsWith(`${basePath}/`))
      );
    });
  } catch {
    return false;
  }
}

// ===========================================
// AUTHENTICATION ERROR FACTORY
// ===========================================

function createAuthenticationError(
  url: string,
  error: AuthRecoveryError
): HttpErrorResponse {
  return new HttpErrorResponse({
    status: 401,

    statusText: 'Unauthorized',

    url,

    error: {
      success: false,

      code: error.code,

      message: error.message,
    },
  });
}

// ===========================================
// AUTHENTICATION INTERCEPTOR
// ===========================================

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const authRecoveryService = inject(AuthRecoveryService);

  // =========================================
  // BYPASS NON-BACKEND REQUESTS
  // =========================================

  if (!isBackendRequest(request.url)) {
    return next(request);
  }

  // =========================================
  // BYPASS PUBLIC ENDPOINTS
  // =========================================

  if (request.context.get(SKIP_AUTH)) {
    return next(request);
  }

  // =========================================
  // CONTROL AUTOMATIC RETRY
  // =========================================

  const retryAllowed =
    request.context.get(RETRY_ON_UNAUTHORIZED) &&
    (request.method === 'GET' || request.method === 'HEAD');

  // =========================================
  // CAPTURE AUTHENTICATION SESSION
  // =========================================

  return defer(() => from(authRecoveryService.captureSession())).pipe(
    switchMap((session) => {
      // =====================================
      // EXECUTE AUTHENTICATED REQUEST
      // =====================================

      const executeRequest = (
        token: string
      ): Observable<HttpEvent<unknown>> => {
        return defer(() => {
          authRecoveryService.assertCurrentSession(session);

          const authenticatedRequest = request.clone({
            setHeaders: {
              Authorization: `Bearer ${token}`,
            },

            withCredentials: false,
          });

          return next(authenticatedRequest).pipe(
            tap(() => {
              authRecoveryService.assertCurrentSession(session);
            })
          );
        });
      };

      // =====================================
      // RETRIEVE FIREBASE TOKEN
      // =====================================

      return defer(() => from(authRecoveryService.getToken(session))).pipe(
        switchMap((token) =>
          executeRequest(token).pipe(
            catchError((error) => {
              // =============================
              // VALIDATE CUSTOMER SESSION
              // =============================

              authRecoveryService.assertCurrentSession(session);

              // =============================
              // CHECK RETRY ELIGIBILITY
              // =============================

              if (
                !(error instanceof HttpErrorResponse) ||
                error.status !== 401 ||
                !retryAllowed
              ) {
                return throwError(() => error);
              }

              // =============================
              // REFRESH FIREBASE TOKEN
              // =============================

              return defer(() =>
                from(authRecoveryService.refreshToken(session))
              ).pipe(
                // ===========================
                // RETRY ONCE ONLY
                // ===========================

                switchMap((refreshedToken) => executeRequest(refreshedToken))
              );
            })
          )
        )
      );
    }),

    // =======================================
    // NORMALIZE AUTHENTICATION ERRORS
    // =======================================

    catchError((error) => {
      if (error instanceof AuthRecoveryError) {
        return throwError(() => createAuthenticationError(request.url, error));
      }

      return throwError(() => error);
    })
  );
};
