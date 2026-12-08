import {
    defineSecret,
    defineString,
    defineInt
  } from "firebase-functions/params";
  
  
  // =============================================
  // PAYMENT SECRETS
  // =============================================
  
  export const PAYSTACK_SECRET_KEY =
    defineSecret("PAYSTACK_SECRET_KEY");
  
  
  // =============================================
  // ENVIRONMENT CONFIGURATION
  // =============================================
  
  export const PAYMENT_CALLBACK_URL =
    defineString("PAYMENT_CALLBACK_URL");
  
  export const VIP_KES_AMOUNT_MINOR =
    defineInt("VIP_KES_AMOUNT_MINOR", {
      default: 0
    });
  
  
  // =============================================
  // VIP PRODUCT CONFIGURATION
  // =============================================
  
  export const VIP_PRODUCT = {
  
    id: "vip_purchase",
  
    name: "Kings Predictions VIP Pass",
  
    description: "24-hour premium prediction access",
  
    amountMinor: 200,
  
    currency: "USD",
  
    durationHours: 24,
  
    durationMs: 24 * 60 * 60 * 1000
  
  } as const;
  
  
  // =============================================
  // PAYSTACK CONFIGURATION
  // =============================================
  
  export const PAYSTACK_CONFIG = {
  
    baseUrl: "https://api.paystack.co",
  
    initializeEndpoint: "/transaction/initialize",
  
    verifyEndpoint: "/transaction/verify"
  
  } as const;
  
  
  // =============================================
  // FIRESTORE COLLECTIONS
  // =============================================
  
  export const COLLECTIONS = {
  
    users: "users",
  
    payments: "payments",
  
    entitlements: "entitlements",
  
    predictions: "dailySingles"
  
  } as const;
  