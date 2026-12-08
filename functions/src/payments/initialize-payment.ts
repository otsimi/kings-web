import {
    onCall,
    HttpsError
  } from "firebase-functions/v2/https";
  
  import {
    getFirestore,
    Timestamp
  } from "firebase-admin/firestore";
  
  import { randomUUID } from "node:crypto";
  
  import * as logger from "firebase-functions/logger";
  
  import {
  
    PAYSTACK_SECRET_KEY,
  
    PAYMENT_CALLBACK_URL,
  
    VIP_KES_AMOUNT_MINOR,
  
    VIP_PRODUCT,
  
    COLLECTIONS
  
  } from "../config/payment.config";
  
  import {
  
    PaymentDocument,
  
    PaymentCurrency,
  
    InitializePaymentResponse
  
  } from "../payment-models/payment.models";
  
  import {
  
    PaystackService
  
  } from "../services/paystack.service";
  
  
  // =============================================
  // INITIALIZE VIP PAYMENT
  // =============================================
  
  export const initializeVipPayment = onCall(
  
    {
  
      region: "us-central1",
  
      secrets: [PAYSTACK_SECRET_KEY],
  
      timeoutSeconds: 60,
  
      memory: "256MiB",
  
      maxInstances: 5
  
    },
  
    async (request): Promise<InitializePaymentResponse> => {
  
      // =========================================
      // 1. REQUIRE AUTHENTICATION
      // =========================================
  
      if (!request.auth) {
  
        throw new HttpsError(
  
          "unauthenticated",
  
          "Please sign in before purchasing VIP access."
  
        );
  
      }
  
  
      const uid = request.auth.uid;
  
      const email = request.auth.token.email;
  
  
      if (typeof email !== "string" || !email) {
  
        throw new HttpsError(
  
          "failed-precondition",
  
          "Your account must have a valid email address."
  
        );
  
      }
  
  
      if (request.auth.token.email_verified !== true) {
  
        throw new HttpsError(
  
          "failed-precondition",
  
          "Please verify your email before purchasing VIP."
  
        );
  
      }
  
  
      // =========================================
      // 2. VALIDATE PAYMENT METHOD
      // =========================================
  
      const paymentMethod = request.data?.paymentMethod;
  
  
      if (
  
        paymentMethod !== "mpesa" &&
  
        paymentMethod !== "card"
  
      ) {
  
        throw new HttpsError(
  
          "invalid-argument",
  
          "Please select a supported payment method."
  
        );
  
      }
  
  
      // =========================================
      // 3. SERVER-CONTROLLED PRICE
      // =========================================
  
      const currency: PaymentCurrency =
  
        paymentMethod === "mpesa" ? "KES" : "USD";
  
  
      const amountMinor =
  
        paymentMethod === "mpesa"
  
          ? VIP_KES_AMOUNT_MINOR.value()
  
          : VIP_PRODUCT.amountMinor;
  
  
      if (
  
        !Number.isSafeInteger(amountMinor) ||
  
        amountMinor <= 0
  
      ) {
  
        throw new HttpsError(
  
          "failed-precondition",
  
          "This payment method is not available yet."
  
        );
  
      }
  
  
      // =========================================
      // 4. CHECK EXISTING VIP ACCESS
      // =========================================
  
      const db = getFirestore();
  
      const entitlementRef = db
  
        .collection(COLLECTIONS.entitlements)
  
        .doc(uid);
  
  
      const entitlementSnapshot =
  
        await entitlementRef.get();
  
  
      const vipExpiresAt =
  
        entitlementSnapshot.data()?.vipExpiresAt;
  
  
      if (
  
        vipExpiresAt instanceof Timestamp &&
  
        vipExpiresAt.toMillis() > Date.now()
  
      ) {
  
        throw new HttpsError(
  
          "failed-precondition",
  
          "You already have an active VIP pass."
  
        );
  
      }
  
  
      // =========================================
      // 5. GENERATE TRANSACTION REFERENCE
      // =========================================
  
      const reference =
  
        `KINGS-VIP-${randomUUID()}`;
  
  
      const paymentRef = db
  
        .collection(COLLECTIONS.payments)
  
        .doc(reference);
  
  
      const now = Timestamp.now();
  
  
      const payment: PaymentDocument = {
  
        uid,
  
        email,
  
        provider: "paystack",
  
        paymentMethod,
  
        transactionReference: reference,
  
        productId: VIP_PRODUCT.id,
  
        amountMinor,
  
        currency,
  
        status: "pending",
  
        providerTransactionId: null,
  
        createdAt: now,
  
        updatedAt: now,
  
        verifiedAt: null,
  
        expiresAt: null
  
      };
  
  
      // =========================================
      // 6. SAVE PENDING TRANSACTION
      // =========================================
  
      await paymentRef.create(payment);
  
  
      // =========================================
      // 7. INITIALIZE PAYSTACK TRANSACTION
      // =========================================
  
      try {
  
        const paystack = new PaystackService(
  
          PAYSTACK_SECRET_KEY.value()
  
        );
  
  
        const transaction =
  
          await paystack.initializeTransaction({
  
            email,
  
            amountMinor,
  
            currency,
  
            reference,
  
            paymentMethod,
  
            callbackUrl: PAYMENT_CALLBACK_URL.value()
  
          });
  
  
        if (transaction.reference !== reference) {
  
          throw new Error(
  
            "Payment reference mismatch."
  
          );
  
        }
  
  
        const checkoutUrl = new URL(
  
          transaction.authorization_url
  
        );
  
  
        if (
  
          checkoutUrl.protocol !== "https:" ||
  
          checkoutUrl.hostname !== "checkout.paystack.com"
  
        ) {
  
          throw new Error(
  
            "Invalid checkout URL."
  
          );
  
        }
  
  
        logger.info(
  
          "VIP payment initialized",
  
          { reference, currency, amountMinor }
  
        );
  
  
        return {
  
          reference,
  
          authorizationUrl: checkoutUrl.toString(),
  
          amountMinor,
  
          currency
  
        };
  
  
      } catch (error) {
  
        logger.error(
  
          "VIP payment initialization failed",
  
          { reference, error }
  
        );
  
  
        // Keep the transaction pending because a network
        // timeout does not prove initialization failed.
        // Reconciliation will handle uncertain outcomes.
  
        throw new HttpsError(
  
          "unavailable",
  
          "Unable to initialize payment. Please try again later."
  
        );
  
      }
  
    }
  
  );
  