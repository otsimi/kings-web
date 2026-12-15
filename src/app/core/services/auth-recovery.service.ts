import { Injectable, inject } from '@angular/core';

import { AuthService } from './auth.service';

// =============================================
// AUTHENTICATION SESSION
// =============================================

export interface AuthenticationSession {
  readonly uid: string;

  readonly generation: number;

  readonly user: NonNullable<ReturnType<AuthService['user']>>;
}

// =============================================
// AUTHENTICATION RECOVERY ERROR
// =============================================

export class AuthRecoveryError extends Error {
  constructor(
    message: string,

    public readonly code:
      | 'AUTHENTICATION_REQUIRED'
      | 'AUTHENTICATION_REFRESH_FAILED'
      | 'AUTHENTICATION_SESSION_CHANGED'
  ) {
    super(message);

    this.name = 'AuthRecoveryError';
  }
}

// =============================================
// ACTIVE TOKEN REFRESH REQUEST
// =============================================

interface ActiveRefreshRequest {
  readonly session: AuthenticationSession;

  readonly promise: Promise<string>;
}

// =============================================
// AUTHENTICATION RECOVERY SERVICE
// =============================================

@Injectable({
  providedIn: 'root',
})
export class AuthRecoveryService {
  private readonly authService = inject(AuthService);

  private refreshRequest: ActiveRefreshRequest | null = null;

  // ===========================================
  // CAPTURE AUTHENTICATION SESSION
  // ===========================================

  async captureSession(): Promise<AuthenticationSession> {
    await this.authService.waitUntilReady();

    const user = this.authService.user();

    if (
      !user ||
      !this.authService.isAuthenticated() ||
      this.authService.signingOut()
    ) {
      throw new AuthRecoveryError(
        'Please sign in to continue.',
        'AUTHENTICATION_REQUIRED'
      );
    }

    const session: AuthenticationSession = {
      uid: user.uid,

      user,

      generation: this.authService.sessionGeneration(),
    };

    this.assertCurrentSession(session);

    return session;
  }

  // ===========================================
  // VALIDATE AUTHENTICATION SESSION
  // ===========================================

  isCurrentSession(session: AuthenticationSession): boolean {
    return (
      this.authService.userId() === session.uid &&
      this.authService.isCurrentAuthenticationSession(
        session.user,
        session.generation
      )
    );
  }

  // ===========================================
  // ASSERT AUTHENTICATION SESSION
  // ===========================================

  assertCurrentSession(session: AuthenticationSession): void {
    if (!this.isCurrentSession(session)) {
      throw new AuthRecoveryError(
        'Your authentication session has changed. Please try again.',
        'AUTHENTICATION_SESSION_CHANGED'
      );
    }
  }

  // ===========================================
  // RETRIEVE AUTHENTICATION TOKEN
  // ===========================================

  async getToken(session: AuthenticationSession): Promise<string> {
    this.assertCurrentSession(session);

    let token: string;

    try {
      token = await this.authService.getAuthToken();
    } catch {
      this.assertCurrentSession(session);

      throw new AuthRecoveryError(
        'Unable to authenticate. Please sign in again.',
        'AUTHENTICATION_REQUIRED'
      );
    }

    this.assertCurrentSession(session);

    if (!token) {
      throw new AuthRecoveryError(
        'Unable to retrieve authentication token.',
        'AUTHENTICATION_REQUIRED'
      );
    }

    return token;
  }

  // ===========================================
  // REFRESH AUTHENTICATION TOKEN
  // ===========================================

  async refreshToken(session: AuthenticationSession): Promise<string> {
    this.assertCurrentSession(session);

    const existingRequest = this.refreshRequest;

    // Share an existing refresh only when it
    // belongs to the same authentication session.

    if (
      existingRequest &&
      this.isSameSession(existingRequest.session, session)
    ) {
      const token = await existingRequest.promise;

      this.assertCurrentSession(session);

      return token;
    }

    // =========================================
    // START A NEW REFRESH OPERATION
    // =========================================

    const promise = this.executeRefresh(session);

    this.refreshRequest = {
      session,

      promise,
    };

    try {
      const token = await promise;

      this.assertCurrentSession(session);

      return token;
    } finally {
      // An older request must not clear a newer
      // session's active refresh operation.

      if (this.refreshRequest?.promise === promise) {
        this.refreshRequest = null;
      }
    }
  }

  // ===========================================
  // EXECUTE TOKEN REFRESH
  // ===========================================

  private async executeRefresh(
    session: AuthenticationSession
  ): Promise<string> {
    this.assertCurrentSession(session);

    let token: string;

    try {
      token = await this.authService.getAuthToken(true);
    } catch {
      this.assertCurrentSession(session);

      throw new AuthRecoveryError(
        'Unable to refresh your authentication session. Please sign in again.',
        'AUTHENTICATION_REFRESH_FAILED'
      );
    }

    this.assertCurrentSession(session);

    if (!token) {
      throw new AuthRecoveryError(
        'The refreshed authentication token is invalid.',
        'AUTHENTICATION_REFRESH_FAILED'
      );
    }

    return token;
  }

  // ===========================================
  // COMPARE AUTHENTICATION SESSIONS
  // ===========================================

  private isSameSession(
    first: AuthenticationSession,

    second: AuthenticationSession
  ): boolean {
    return (
      first.uid === second.uid &&
      first.user === second.user &&
      first.generation === second.generation
    );
  }
}
