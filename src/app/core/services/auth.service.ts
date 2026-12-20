
import {
  Injectable,
  inject,
  signal,
  computed,
  NgZone,
  DestroyRef
} from '@angular/core';

import {
  Auth,
  User,
  UserCredential,
  GoogleAuthProvider,
  browserLocalPersistence,
  setPersistence,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  reload,
  getIdToken,
  signOut,
  Unsubscribe
} from 'firebase/auth';

import { FirebaseError } from 'firebase/app';

import { FirebaseService } from './firebase.service';


@Injectable({
  providedIn: 'root'
})
export class AuthService {

  // =============================================
  // DEPENDENCIES
  // =============================================

  private readonly firebaseService =
    inject(FirebaseService);

  private readonly ngZone =
    inject(NgZone);

  private readonly destroyRef =
    inject(DestroyRef);

  private readonly auth: Auth =
    this.firebaseService.auth;

  private unsubscribe: Unsubscribe | null = null;

  private readonly initializationPromise: Promise<void>;


  // =============================================
  // INTERNAL STATE
  // =============================================

  private readonly userState =
    signal<User | null>(null);

  private readonly initializedState =
    signal(false);

  private readonly loadingState =
    signal(false);

  private readonly errorState =
    signal<string | null>(null);

  private readonly userRevision = signal(0);

private readonly sessionGenerationState = signal(0);

private readonly signingOutState = signal(false);


  // =============================================
  // PUBLIC READONLY STATE
  // =============================================

  readonly user =
    this.userState.asReadonly();

  readonly initialized =
    this.initializedState.asReadonly();

  readonly loading =
    this.loadingState.asReadonly();

  readonly error =
    this.errorState.asReadonly();

    readonly sessionGeneration =
  this.sessionGenerationState.asReadonly();

readonly signingOut =
  this.signingOutState.asReadonly();


  // =============================================
  // COMPUTED AUTHENTICATION STATE
  // =============================================

  readonly isAuthenticated = computed(() =>

    this.userState() !== null

  );


  readonly userId = computed(() =>

    this.userState()?.uid || null

  );


  readonly displayName = computed(() => {

    this.userRevision();

    const user = this.userState();

    return user?.displayName?.trim()

      || user?.email?.split('@')[0]

      || 'User';

  });


  readonly email = computed(() => {

    this.userRevision();

    return this.userState()?.email || '';

  });


  readonly photoURL = computed(() => {

    this.userRevision();

    return this.userState()?.photoURL || null;

  });


  readonly emailVerified = computed(() => {

    this.userRevision();

    return this.userState()?.emailVerified ?? false;

  });


  // =============================================
  // CONSTRUCTOR
  // =============================================

  constructor() {

    this.initializationPromise =
      this.initializeAuth();

    this.destroyRef.onDestroy(() => {

      if (this.unsubscribe) {

        this.unsubscribe();

        this.unsubscribe = null;

      }

    });

  }


  // =============================================
  // INITIALIZE FIREBASE AUTHENTICATION
  // =============================================

  private async initializeAuth(): Promise<void> {

    try {

      await setPersistence(
        this.auth,
        browserLocalPersistence
      );

    } catch (error) {

      console.warn(
        '[AuthService] Persistence configuration failed:',
        error
      );

    }

    return new Promise<void>(resolve => {

      this.unsubscribe = onAuthStateChanged(

        this.auth,

        user => {

          this.ngZone.run(() => {

            this.updateUserState(user);

            this.initializedState.set(true);

            resolve();

          });

        },

        error => {

          this.ngZone.run(() => {

            this.sessionGenerationState.update(
              generation => generation + 1
            );
            
            this.updateUserState(null);

            this.initializedState.set(true);

            this.errorState.set(
              this.getErrorMessage(error)
            );

            console.error(
              '[AuthService] Initialization failed:',
              error
            );

            resolve();

          });

        }

      );

    });

  }


  // =============================================
  // WAIT FOR AUTHENTICATION INITIALIZATION
  // =============================================

  async waitUntilReady(): Promise<void> {

    await this.initializationPromise;

  }


  // =============================================
  // REGISTER WITH EMAIL AND PASSWORD
  // =============================================

  async register(

    name: string,

    email: string,

    password: string

  ): Promise<UserCredential> {

    return this.execute(async () => {

      const displayName = name.trim();

      if (
        displayName.length < 2 ||
        displayName.length > 100
      ) {

        throw new Error(
          'Display name must contain between 2 and 100 characters.'
        );

      }

      const credential =
        await createUserWithEmailAndPassword(

          this.auth,

          email.trim(),

          password

        );

      await updateProfile(

        credential.user,

        {
          displayName: displayName
        }

      );

      this.updateUserState(
        credential.user
      );

      // Send verification email without treating
      // email delivery failure as registration failure.

      try {

        await sendEmailVerification(
          credential.user
        );

      } catch (error) {

        console.warn(
          '[AuthService] Verification email failed:',
          error
        );

      }

      return credential;

    });

  }


  // =============================================
  // EMAIL AND PASSWORD LOGIN
  // =============================================

  async login(

    email: string,

    password: string

  ): Promise<UserCredential> {

    return this.execute(async () => {

      const credential =
        await signInWithEmailAndPassword(

          this.auth,

          email.trim(),

          password

        );

      this.updateUserState(
        credential.user
      );

      return credential;

    });

  }


  // =============================================
  // GOOGLE SIGN-IN
  // =============================================

  async loginWithGoogle(): Promise<UserCredential> {
    return this.execute(async () => {
  
      const provider = new GoogleAuthProvider();
  
      provider.setCustomParameters({
        prompt: 'select_account'
      });
  
      const credential = await signInWithPopup(
        this.auth,
        provider
      );
  
      this.updateUserState(credential.user);
  
      return credential;
  
    }, true);
  }


  // =============================================
  // UPDATE DISPLAY NAME
  // =============================================

  async updateDisplayName(

    displayName: string

  ): Promise<void> {

    return this.execute(async () => {

      const user = this.requireUser();

      const name = displayName.trim();

      if (
        name.length < 2 ||
        name.length > 100
      ) {

        throw new Error(
          'Display name must contain between 2 and 100 characters.'
        );

      }

      await updateProfile(user, {

        displayName: name

      });

      this.updateUserState(
        this.auth.currentUser
      );

    });

  }


  // =============================================
  // RESEND EMAIL VERIFICATION
  // =============================================

  async resendVerification(): Promise<void> {

    return this.execute(async () => {

      const user = this.requireUser();

      if (!user.email) {

        throw new Error(
          'No email address is associated with this account.'
        );

      }

      if (user.emailVerified) {

        throw new Error(
          'Your email address is already verified.'
        );

      }

      await sendEmailVerification(user);

    });

  }


  // =============================================
  // REFRESH AUTHENTICATED USER
  // =============================================

  async refreshUser(): Promise<void> {

    return this.execute(async () => {

      const user = this.requireUser();

      await reload(user);

      // Refresh the Firebase ID token so updated
      // verification claims reach backend services.

      await getIdToken(user, true);

      this.updateUserState(
        this.auth.currentUser
      );

    });

  }


  // =============================================
  // PASSWORD RESET
  // =============================================

  async resetPassword(

    email: string

  ): Promise<void> {

    return this.execute(async () => {

      const address = email.trim();

      if (!address) {

        throw new Error(
          'Please enter your email address.'
        );

      }

      await sendPasswordResetEmail(

        this.auth,

        address

      );

    });

  }


  
// =============================================
// GET FIREBASE AUTHENTICATION TOKEN
// =============================================

async getAuthToken(
  forceRefresh: boolean = false
): Promise<string> {

  await this.waitUntilReady();

  const user = this.auth.currentUser;

  const generation =
    this.sessionGeneration();

  if (
    !user ||
    this.signingOut() ||
    this.userState() !== user
  ) {

    throw new Error(
      'Authentication required. Please sign in.'
    );

  }

  const token =
    await user.getIdToken(forceRefresh);

  // Reject a token obtained for an outdated
  // authentication session.

  if (
    this.signingOut() ||
    this.auth.currentUser !== user ||
    this.userState() !== user ||
    this.sessionGeneration() !== generation
  ) {

    throw new Error(
      'Your authentication session has changed.'
    );

  }

  if (!token) {

    throw new Error(
      'Unable to retrieve authentication token.'
    );

  }

  return token;

}


// =============================================
// VALIDATE CURRENT AUTHENTICATION SESSION
// =============================================

isCurrentAuthenticationSession(
  user: User,
  generation: number
): boolean {

  return (

    this.initialized() &&

    !this.signingOut() &&

    this.isAuthenticated() &&

    this.sessionGeneration() === generation &&

    this.userState() === user &&

    this.auth.currentUser === user

  );

}



  
// =============================================
// LOGOUT
// =============================================

async logout(): Promise<void> {

  return this.execute(async () => {

    this.signingOutState.set(true);

    // Immediately invalidate outstanding
    // authenticated operations.

    this.sessionGenerationState.update(
      generation => generation + 1
    );

    try {

      await signOut(this.auth);

      this.updateUserState(null);

    } finally {

      // Synchronize with Firebase's actual state,
      // including when sign-out fails.

      this.updateUserState(
        this.auth.currentUser
      );

      this.signingOutState.set(false);

    }

  });

}



  // =============================================
  // REQUIRE AUTHENTICATED USER
  // =============================================

  private requireUser(): User {

    const user = this.auth.currentUser;

    if (!user) {

      throw new Error(
        'You must sign in to continue.'
      );

    }

    return user;

  }


  // =============================================
  // UPDATE REACTIVE USER STATE
  // =============================================

  
// =============================================
// UPDATE REACTIVE USER STATE
// =============================================

private updateUserState(
  user: User | null
): void {

  this.ngZone.run(() => {

    const previousUser =
      this.userState();

    const sessionChanged =
      previousUser !== user ||
      previousUser?.uid !== user?.uid;

    // Increment only when the authentication
    // session changes.

    if (sessionChanged) {

      this.sessionGenerationState.update(
        generation => generation + 1
      );

    }

    this.userState.set(user);

    // Profile revisions remain independent
    // of authentication session generations.

    this.userRevision.update(
      revision => revision + 1
    );

  });

}



  // =============================================
  // CLEAR ERROR
  // =============================================

  clearError(): void {

    this.errorState.set(null);

  }


  // =============================================
  // SHARED AUTHENTICATION ACTION HANDLER
  // =============================================

  private async execute<T>(
    action: () => Promise<T>,
    requiresUserGesture = false
  ): Promise<T> {
  
    // Popup authentication must not wait asynchronously
    // for service initialization.
  
    if (requiresUserGesture) {
  
      if (!this.initialized()) {
  
        const message =
          'Authentication is initializing. Please try again.';
  
        this.errorState.set(message);
  
        throw new Error(message);
  
      }
  
    } else {
  
      await this.waitUntilReady();
  
    }
  
  
    // Prevent concurrent authentication operations.
  
    if (this.loadingState()) {
  
      throw new Error(
        'Another authentication operation is in progress.'
      );
  
    }
  
    this.loadingState.set(true);
    this.errorState.set(null);
  
    try {
  
      return await action();
  
    } catch (error) {
  
      const message = this.getErrorMessage(error);
  
      this.errorState.set(message);
  
      console.error(
        '[AuthService] Authentication error:',
        error
      );
  
      throw error;
  
    } finally {
  
      this.loadingState.set(false);
  
    }
  
  }


  // =============================================
  // FIREBASE ERROR HANDLING
  // =============================================

  private getErrorMessage(

    error: unknown

  ): string {

    if (error instanceof FirebaseError) {

      switch (error.code) {

        case 'auth/invalid-email':

          return 'Please enter a valid email address.';


        case 'auth/email-already-in-use':

          return 'An account with this email address already exists.';


        case 'auth/weak-password':

          return 'Your password is too weak. Please choose a stronger password.';


        case 'auth/user-not-found':

        case 'auth/wrong-password':

        case 'auth/invalid-credential':

        case 'auth/invalid-login-credentials':

          return 'Incorrect email address or password.';


        case 'auth/user-disabled':

          return 'This account has been disabled.';


        case 'auth/too-many-requests':

          return 'Too many attempts. Please try again later.';


        case 'auth/network-request-failed':

          return 'Network connection failed. Please check your internet connection.';


        case 'auth/popup-closed-by-user':

          return 'Google Sign-In was cancelled.';


        case 'auth/popup-blocked':

          return 'The sign-in popup was blocked by your browser.';


        case 'auth/cancelled-popup-request':

          return 'Another sign-in request is already in progress.';


        case 'auth/account-exists-with-different-credential':

          return 'This email is associated with another sign-in method.';


        case 'auth/operation-not-allowed':

          return 'This authentication method is not enabled.';


        case 'auth/unauthorized-domain':

          return 'This domain is not authorized for Firebase Authentication.';


        case 'auth/requires-recent-login':

          return 'Please sign in again to complete this operation.';


        case 'auth/user-token-expired':

        case 'auth/invalid-user-token':

          return 'Your session has expired. Please sign in again.';


        case 'auth/internal-error':

          return 'An authentication error occurred. Please try again.';


        default:

          return 'Unable to complete authentication. Please try again.';

      }

    }

    if (error instanceof Error) {

      return error.message;

    }

    return 'An unexpected error occurred.';

  }

}
