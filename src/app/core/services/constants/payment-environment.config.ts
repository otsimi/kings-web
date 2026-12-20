import { environment } from '../../../../environments/environment';

type PaymentEnvironment = {
  production: boolean;
  payment: {
    mode: string;
    sandboxEnabled: boolean;
    liveEnabled?: boolean;
    apiBaseUrl: string;
  };
};

// Production is live-only. Development is test-only.
// The endpoint must be a root URL; the services append /api/... themselves.
export function isPaymentEnvironmentValid(
  config: PaymentEnvironment = environment
): boolean {
  const { production, payment } = config;

  if (payment.mode !== (production ? 'live' : 'test')) {
    return false;
  }

  try {
    const url = new URL(payment.apiBaseUrl);

    const loopback =
      url.hostname === 'localhost' ||
      url.hostname === '127.0.0.1' ||
      url.hostname === '[::1]' ||
      url.hostname.endsWith('.localhost');

    const validProtocol = production
      ? url.protocol === 'https:' && !loopback
      : url.protocol === 'https:' ||
        (url.protocol === 'http:' && loopback);

    return validProtocol &&
      !url.username && !url.password &&
      !url.search && !url.hash &&
      url.pathname === '/';
  } catch {
    return false;
  }
}

// Mode labels and existing payment processing do NOT depend on
// the switch that enables new checkout initialization.
export function isSandboxMode(
  config: PaymentEnvironment = environment
): boolean {
  return !config.production && isPaymentEnvironmentValid(config);
}

export function isPaymentInitializationEnabled(
  config: PaymentEnvironment = environment
): boolean {
  return isPaymentEnvironmentValid(config) &&
    (config.production
      ? config.payment.liveEnabled === true
      : config.payment.sandboxEnabled === true);
}
