
import { inject } from '@angular/core';

import {
  HttpInterceptorFn,
  HttpErrorResponse
} from '@angular/common/http';

import {
  defer,
  from,
  switchMap,
  catchError,
  throwError
} from 'rxjs';

import { AuthService } from '../auth.service';

import { SKIP_AUTH } from '../tokens/http-context.tokens';

import { environment } from '../../../../environments/environment';


// =============================================
// VERIFY TRUSTED BACKEND URL
// =============================================

function isBackendRequest(
  requestUrl: string
): boolean {

  try {

    const apiUrl = new URL(
      environment.apiBaseUrl
    );

    const targetUrl = new URL(requestUrl);

    const apiPath = apiUrl.pathname.replace(
      /\/+$/,
      ''
    );

    const isSameOrigin =
      targetUrl.origin === apiUrl.origin;

    const isApiPath =
      targetUrl.pathname === apiPath ||
      targetUrl.pathname.startsWith(
        `${apiPath}/`
      );

    return isSameOrigin && isApiPath;

  } catch {

    return false;

  }

}


// =============================================
// AUTHENTICATION INTERCEPTOR
// =============================================

export const authInterceptor: HttpInterceptorFn = (
  request,
  next
) => {

  const authService = inject(AuthService);


  // ===========================================
  // IGNORE EXTERNAL AND PUBLIC REQUESTS
  // ===========================================

  if (
    !isBackendRequest(request.url) ||
    request.context.get(SKIP_AUTH)
  ) {

    return next(request);

  }


  // ===========================================
  // RETRIEVE FIREBASE ID TOKEN
  // ===========================================

  return defer(() =>
    from(authService.getAuthToken())
  ).pipe(

    catchError(() => {

      return throwError(() =>
        new HttpErrorResponse({

          status: 401,

          statusText: 'Unauthorized',

          url: request.url,

          error: {
            success: false,
            code: 'AUTH_REQUIRED',
            message: 'Unable to authenticate. Please sign in again.'
          }

        })
      );

    }),


    // =========================================
    // ATTACH TOKEN AND FORWARD REQUEST
    // =========================================

    switchMap((token) => {

      const authenticatedRequest =
        request.clone({

          setHeaders: {

            Authorization: `Bearer ${token}`

          }

        });

      return next(authenticatedRequest);

    })

  );

};
