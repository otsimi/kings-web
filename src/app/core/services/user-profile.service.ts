import {
  Injectable,
  inject,
  signal,
  NgZone,
  DestroyRef
} from '@angular/core';

import {
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  Unsubscribe
} from 'firebase/firestore';

import { User } from 'firebase/auth';

import { FirebaseService } from './firebase.service';

import { UserProfile } from
  './models/user-profile.model';


@Injectable({
  providedIn: 'root'
})
export class UserProfileService {

  private readonly firebaseService =
    inject(FirebaseService);

  private readonly ngZone =
    inject(NgZone);

  private readonly destroyRef =
    inject(DestroyRef);


  private unsubscribe: Unsubscribe | null = null;

  private generation = 0;


  // =============================================
  // INTERNAL STATE
  // =============================================

  private readonly profileState =
    signal<UserProfile | null>(null);

  private readonly loadingState =
    signal(false);

  private readonly errorState =
    signal<string | null>(null);


  // =============================================
  // PUBLIC STATE
  // =============================================

  readonly profile =
    this.profileState.asReadonly();

  readonly loading =
    this.loadingState.asReadonly();

  readonly error =
    this.errorState.asReadonly();


  constructor() {

    this.destroyRef.onDestroy(() => {
      this.stopListening();
    });

  }


  // =============================================
  // CREATE OR SYNCHRONIZE PROFILE
  // =============================================

  async syncProfile(user: User): Promise<void> {

    const profileRef = doc(
      this.firebaseService.firestore,
      'users',
      user.uid
    );

    await runTransaction(
      this.firebaseService.firestore,
      async transaction => {

        const snapshot =
          await transaction.get(profileRef);

        const profileData = {

          uid: user.uid,

          displayName:
            user.displayName?.trim() || '',

          email: user.email || '',

          photoURL: user.photoURL || null

        };

        if (!snapshot.exists()) {

          transaction.set(profileRef, {

            ...profileData,

            createdAt: serverTimestamp(),

            updatedAt: serverTimestamp()

          });

        } else {

          const existing = snapshot.data();

          const changed =

            existing['displayName'] !==
              profileData.displayName ||

            existing['email'] !==
              profileData.email ||

            existing['photoURL'] !==
              profileData.photoURL;

          if (changed) {

            transaction.update(profileRef, {

              ...profileData,

              updatedAt: serverTimestamp()

            });

          }

        }

      }
    );

  }


  // =============================================
  // START PROFILE LISTENER
  // =============================================

  async startListening(user: User): Promise<void> {

    this.stopListening();

    const generation = this.generation;

    this.loadingState.set(true);

    this.errorState.set(null);

    try {

      await this.syncProfile(user);

      if (generation !== this.generation) {
        return;
      }

      const profileRef = doc(
        this.firebaseService.firestore,
        'users',
        user.uid
      );

      this.unsubscribe = onSnapshot(

        profileRef,

        snapshot => {

          if (generation !== this.generation) {
            return;
          }

          this.ngZone.run(() => {

            this.profileState.set(

              snapshot.exists()

                ? snapshot.data() as UserProfile

                : null

            );

            this.loadingState.set(false);

            this.errorState.set(null);

          });

        },

        error => {

          if (generation !== this.generation) {
            return;
          }

          this.ngZone.run(() => {

            this.loadingState.set(false);

            this.errorState.set(
              'Unable to retrieve your profile.'
            );

            console.error(
              '[UserProfileService]',
              error
            );

          });

        }

      );

    } catch (error) {

      if (generation !== this.generation) {
        return;
      }

      this.loadingState.set(false);

      this.errorState.set(
        'Unable to synchronize your profile.'
      );

      console.error(
        '[UserProfileService]',
        error
      );

    }

  }


  // =============================================
  // CLEANUP
  // =============================================

  stopListening(): void {

    this.generation++;

    if (this.unsubscribe) {

      this.unsubscribe();

      this.unsubscribe = null;

    }

    this.profileState.set(null);

    this.loadingState.set(false);

    this.errorState.set(null);

  }

}
