import { HttpContextToken } from '@angular/common/http';


// ===========================================
// SKIP AUTHENTICATION
// ===========================================

export const SKIP_AUTH =
  new HttpContextToken<boolean>(
    () => false
  );


// ===========================================
// ALLOW AUTHENTICATION RETRY
// ===========================================

export const RETRY_ON_UNAUTHORIZED =
  new HttpContextToken<boolean>(
    () => false
  );
