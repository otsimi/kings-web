import {
  Injectable,
  inject,
  signal,
  computed,
  NgZone,
  DestroyRef
} from '@angular/core';

import {
  User,
  UserCredential,
  GoogleAuthProvider,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  reload,
  signOut,
  setPersistence,
  browserLocalPersistence
} from 'firebase/auth';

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

  private readonly auth =
    this.firebaseService.auth;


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


  // =============================================
  // PUBLIC STATE
  // =============================================

  readonly user =
    this.userState.asReadonly();

  readonly initialized =
    this.initializedState.asReadonly();

  readonly loading =
    this.loadingState.asReadonly();

  readonly error =
    this.errorState.asReadonly();


  readonly isAuthenticated = computed(() =>
    this.userState() !== null
  );

  readonly userId = computed(() =>
    this.userState()?.uid ?? null
  );

  readonly displayName = computed(() =>
    this.userState()?.displayName ?? 'User'
  );

  readonly email = computed(() =>
    this.userState()?.email ?? ''
  );

  readonly photoURL = computed(() =>
    this.userState()?.photoURL ?? null
  );

  readonly emailVerified = computed(() =>
    this.userState()?.emailVerified ?? false
  );


  // =============================================
  // AUTH INITIALIZATION
  // =============================================

  private readonly readyPromise: Promise<void>;

  private readonly persistenceReady: Promise<void>;


  constructor() {

    this.persistenceReady = setPersistence(
      this.auth,
      browserLocalPersistence
    ).catch(error => {

      console.warn(
        '[AuthService] Persistence unavailable:',
        error
      );

    });


    this.readyPromise = new Promise<void>(resolve => {

      const unsubscribe = onAuthStateChanged(

        this.auth,

        user => {

          this.ngZone.run(() => {

            this.userState.set(user);

            this.initializedState.set(true);

            resolve();

          });

        },

        error => {

          this.ngZone.run(() => {

            this.errorState.set(
              'Unable to initialize authentication.'
            );

            this.initializedState.set(true);

            resolve();

            console.error(
              '[AuthService] Initialization error:',
              error
            );

          });

        }

      );

      this.destroyRef.onDestroy(unsubscribe);

    });

  }


  // =============================================
  // WAIT FOR AUTHENTICATION
  // =============================================

  async waitUntilReady(): Promise<void> {

    await this.readyPromise;

  }


  // =============================================
  // REGISTER
  // =============================================

  async register(
    name: string,
    email: string,
    password: string
  ): Promise<UserCredential> {

    return this.execute(async () => {

      await this.persistenceReady;

      const credential =
        await createUserWithEmailAndPassword(

          this.auth,

          email.trim(),

          password

        );

      try {

        await updateProfile(credential.user, {

          displayName: name.trim()

        });

      } catch (error) {

        console.warn(
          '[AuthService] Profile update failed:',
          error
        );

      }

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

      this.userState.set(credential.user);

      return credential;

    });

  }


  // =============================================
  // EMAIL LOGIN
  // =============================================

  async login(
    email: string,
    password: string
  ): Promise<UserCredential> {

    return this.execute(async () => {

      await this.persistenceReady;

      const credential =
        await signInWithEmailAndPassword(

          this.auth,

          email.trim(),

          password

        );

      this.userState.set(credential.user);

      return credential;

    });

  }


  // =============================================
  // GOOGLE SIGN-IN
  // =============================================

  async loginWithGoogle(): Promise<UserCredential> {

    return this.execute(async () => {

      await this.persistenceReady;

      const provider = new GoogleAuthProvider();

      provider.setCustomParameters({

        prompt: 'select_account'

      });

      const credential = await signInWithPopup(

        this.auth,

        provider

      );

      this.userState.set(credential.user);

      return credential;

    });

  }


  // =============================================
  // PASSWORD RESET
  // =============================================

  async resetPassword(email: string): Promise<void> {

    return this.execute(async () => {

      await sendPasswordResetEmail(

        this.auth,

        email.trim()

      );

    });

  }


  // =============================================
  // RESEND VERIFICATION
  // =============================================

  async resendVerification(): Promise<void> {

    return this.execute(async () => {

      const user = this.auth.currentUser;

      if (!user) {

        throw new Error('No authenticated user.');

      }

      if (!user.emailVerified) {

        await sendEmailVerification(user);

      }

    });

  }


  // =============================================
  // REFRESH USER
  // =============================================

  async refreshUser(): Promise<void> {

    const user = this.auth.currentUser;

    if (!user) {

      this.userState.set(null);

      return;

    }

    await reload(user);

    await user.getIdToken(true);

    // Firebase may mutate the same User object.
    // Reset the signal so computed values refresh.

    this.userState.set(null);

    this.userState.set(this.auth.currentUser);

  }


  // =============================================
  // LOGOUT
  // =============================================

  async logout(): Promise<void> {

    return this.execute(async () => {

      await signOut(this.auth);

      this.userState.set(null);

    });

  }


  // =============================================
  // CLEAR ERRORS
  // =============================================

  clearError(): void {

    this.errorState.set(null);

  }


  // =============================================
  // SHARED AUTH EXECUTION
  // =============================================

  private async execute<T>(
    operation: () => Promise<T>
  ): Promise<T> {

    this.loadingState.set(true);

    this.errorState.set(null);

    try {

      return await operation();

    } catch (error) {

      this.errorState.set(
        this.getErrorMessage(error)
      );

      throw error;

    } finally {

      this.loadingState.set(false);

    }

  }


  // =============================================
  // FRIENDLY ERROR MESSAGES
  // =============================================

  private getErrorMessage(error: unknown): string {

    const code = (
      error as { code?: string } | null
    )?.code;

    switch (code) {

      case 'auth/invalid-email':

        return 'Please enter a valid email address.';


      case 'auth/email-already-in-use':

        return 'An account already exists with this email.';


      case 'auth/weak-password':

        return 'Please choose a stronger password.';


      case 'auth/invalid-credential':

      case 'auth/user-not-found':

      case 'auth/wrong-password':

        return 'Incorrect email address or password.';


      case 'auth/user-disabled':

        return 'This account is currently unavailable.';


      case 'auth/too-many-requests':

        return 'Too many attempts. Please try again later.';


      case 'auth/network-request-failed':

        return 'Network error. Check your internet connection.';


      case 'auth/popup-closed-by-user':

        return 'Google Sign-In was cancelled.';


      case 'auth/popup-blocked':

        return 'Please allow popups and try again.';


      case 'auth/unauthorized-domain':

        return 'This domain is not authorized for authentication.';


      case 'auth/account-exists-with-different-credential':

        return 'Please sign in using your original sign-in method.';


      default:

        return 'Authentication failed. Please try again.';

    }

  }

}
