
import { HttpContextToken } from '@angular/common/http';


// =============================================
// SKIP AUTHENTICATION
// =============================================

export const SKIP_AUTH = new HttpContextToken<boolean>(
  () => false
);
