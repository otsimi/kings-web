import {

    initializeApp,
  
    getApps
  
  } from "firebase-admin/app";
  
  
  // =============================================
  // INITIALIZE FIREBASE ADMIN
  // =============================================
  
  if (getApps().length === 0) {
  
    initializeApp();
  
  }
  
  
  // =============================================
  // PAYMENT FUNCTIONS
  // =============================================
  
  export {
  
    initializeVipPayment
  
  } from "./payments/initialize-payment";
  