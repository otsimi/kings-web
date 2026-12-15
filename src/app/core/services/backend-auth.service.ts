import {
  Injectable,
  inject
} from '@angular/core';

import {
  HttpClient,
  HttpContext
} from '@angular/common/http';

import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

import { SKIP_AUTH, RETRY_ON_UNAUTHORIZED } from './tokens/http-context.tokens';


// =============================================
// BACKEND USER MODEL
// =============================================

export interface BackendUser {

  uid: string;

  email: string | null;

  emailVerified: boolean;

  displayName: string | null;

  photoURL: string | null;

}


// =============================================
// AUTHENTICATION RESPONSE
// =============================================

export interface BackendAuthResponse {

  success: boolean;

  data: {

    authenticated: boolean;

    user: BackendUser;

  };

}


// =============================================
// HEALTH RESPONSE
// =============================================

export interface BackendHealthResponse {

  success: boolean;

  service: string;

  status: string;

  runtime?: string;

}


// =============================================
// BACKEND AUTHENTICATION SERVICE
// =============================================

@Injectable({
  providedIn: 'root'
})
export class BackendAuthService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    environment.apiBaseUrl.replace(/\/+$/, '');



  // ===========================================
  // VERIFY BACKEND AUTHENTICATION
  // ===========================================

  verifyAuthentication(): Observable<BackendAuthResponse> {

    return this.http.get<BackendAuthResponse>(
  
      `${this.apiUrl}/auth/verify`,
  
      {
  
        context: new HttpContext().set(
          RETRY_ON_UNAUTHORIZED,
          true
        )
  
      }
  
    );
  
  }



  // ===========================================
  // PUBLIC HEALTH CHECK
  // ===========================================

  checkHealth():
    Observable<BackendHealthResponse> {

    return this.http.get<BackendHealthResponse>(

      `${this.apiUrl}/health`,

      {

        context: new HttpContext().set(
          SKIP_AUTH,
          true
        )

      }

    );

  }

}
