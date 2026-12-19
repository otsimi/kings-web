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

import {
  Auth,
  getAuth
} from 'firebase/auth';

import {
  environment
} from '../../../environments/environment';


@Injectable({
  providedIn: 'root'
})
export class FirebaseService {

  readonly app: FirebaseApp;

  readonly firestore: Firestore;

  readonly auth: Auth;


  constructor() {

    this.app = getApps().length === 0

      ? initializeApp(environment.firebase)

      : getApp();


    this.firestore = getFirestore(this.app);

    this.auth = getAuth(this.app);


    if (!environment.production) {

      console.log(
        '[Firebase] Initialized successfully'
      );

      console.log(
        '[Firebase] Project:',
        this.app.options.projectId
      );

    }

  }

}