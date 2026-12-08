import {
    PAYSTACK_CONFIG
  } from "../config/payment.config";
  
  import {
    PaystackResponse,
    PaystackInitializationData,
    PaystackVerificationData,
    PaymentCurrency,
    PaymentMethod
  } from "../payment-models/payment.models";
  
  
  interface InitializeTransactionOptions {
  
    email: string;
  
    amountMinor: number;
  
    currency: PaymentCurrency;
  
    reference: string;
  
    paymentMethod: PaymentMethod;
  
    callbackUrl: string;
  
  }
  
  
  export class PaystackService {
  
    constructor(
      private readonly secretKey: string
    ) {}
  
  
    // ===========================================
    // INITIALIZE TRANSACTION
    // ===========================================
  
    async initializeTransaction(
  
      options: InitializeTransactionOptions
  
    ): Promise<PaystackInitializationData> {
  
      const channels =
  
        options.paymentMethod === "mpesa"
  
          ? ["mobile_money"]
  
          : ["card"];
  
  
      return this.request<PaystackInitializationData>(
  
        PAYSTACK_CONFIG.initializeEndpoint,
  
        {
  
          method: "POST",
  
          body: JSON.stringify({
  
            email: options.email,
  
            amount: options.amountMinor,
  
            currency: options.currency,
  
            reference: options.reference,
  
            callback_url: options.callbackUrl,
  
            channels
  
          })
  
        }
  
      );
  
    }
  
  
    // ===========================================
    // VERIFY TRANSACTION
    // ===========================================
  
    async verifyTransaction(
  
      reference: string
  
    ): Promise<PaystackVerificationData> {
  
      return this.request<PaystackVerificationData>(
  
        `${PAYSTACK_CONFIG.verifyEndpoint}/` +
        encodeURIComponent(reference),
  
        {
  
          method: "GET"
  
        }
  
      );
  
    }
  
  
    // ===========================================
    // SHARED API REQUEST
    // ===========================================
  
    private async request<T>(
  
      endpoint: string,
  
      options: RequestInit
  
    ): Promise<T> {
  
      const response = await fetch(
  
        `${PAYSTACK_CONFIG.baseUrl}${endpoint}`,
  
        {
  
          ...options,
  
          headers: {
  
            Authorization: `Bearer ${this.secretKey}`,
  
            "Content-Type": "application/json",
  
            Accept: "application/json"
  
          },
  
          signal: AbortSignal.timeout(20000)
  
        }
  
      );
  
  
      if (!response.ok) {
  
        throw new Error(
          `Payment provider HTTP error: ${response.status}`
        );
  
      }
  
  
      const result =
  
        await response.json() as PaystackResponse<T>;
  
  
      if (!result.status || !result.data) {
  
        throw new Error(
          "Payment provider rejected the request."
        );
  
      }
  
  
      return result.data;
  
    }
  
  }
  