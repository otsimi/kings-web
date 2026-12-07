import { Injectable } from '@angular/core';

import {
  FirebaseApp,
  initializeApp,
  getApps,
  getApp
} from 'firebase/app';

import {
  Firestore,
  getFirestore
} from 'firebase/firestore';

import { environment } from
  '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class FirebaseService {

  readonly app: FirebaseApp;

  readonly firestore: Firestore;

  constructor() {

    // Prevent duplicate Firebase initialization

    this.app = getApps().length === 0
      ? initializeApp(environment.firebase)
      : getApp();

    // Initialize Cloud Firestore

    this.firestore = getFirestore(this.app);

    console.log(
      '[Firebase] Initialized successfully'
    );

    console.log(
      '[Firebase] Project:',
      this.app.options.projectId
    );

  }

}
