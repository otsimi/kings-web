import {
  Injectable,
  PLATFORM_ID,
  DestroyRef,
  computed,
  inject,
  signal
} from '@angular/core';

import { isPlatformBrowser } from '@angular/common';
import { environment } from '../../../environments/environment';
import { REWARDED_AD_CONFIG, SINGLE_TIPS_ACCESS_CONFIG } from './constants/ad.config';
import { AppSettingsService } from './app-settings.service';

// =============================================
// ACCESS RECORD
// =============================================
interface SingleTipsAccessRecord {
  readonly date: string;
  readonly mode: 'development' | 'live';
}

@Injectable({ providedIn: 'root' })
export class SingleTipsAccessService {

  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly appSettingsService = inject(AppSettingsService);

  private readonly isBrowser = isPlatformBrowser(this.platformId);
  private readonly storageKey = REWARDED_AD_CONFIG.storageKey;
  private readonly accessState = signal<SingleTipsAccessRecord | null>(null);

  private readonly dateFormatter =
  new Intl.DateTimeFormat('en-GB', {

    timeZone: REWARDED_AD_CONFIG.timeZone,

    year: 'numeric',

    month: '2-digit',

    day: '2-digit'

  });

  private readonly currentDate = signal(this.getCurrentDate());

  // ===========================================
  // PUBLIC ACCESS STATE
  // ===========================================
  readonly isTemporaryFreeAccess = computed(() =>
    environment.production &&
    SINGLE_TIPS_ACCESS_CONFIG.temporaryFreeProductionAccess &&
    this.appSettingsService.singleTipsFreeAccess()
  );

  readonly hasAccess = computed(() => {
    if (this.isTemporaryFreeAccess()) {
      return true;
    }

    const record = this.accessState();
    return record !== null && this.isValidRecord(record, this.currentDate());
  });

  // ===========================================
  // INITIALIZATION
  // ===========================================
  constructor() {
    if (!this.isBrowser) {
      return;
    }

    this.restoreAccess();
const timer = window.setInterval(() => {
      this.refreshAccess();
    }, 10_000);

    const onVisibilityChange = () => {
      this.refreshAccess();
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key === this.storageKey || event.key === null) {
        this.restoreAccess();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('storage', onStorage);

    this.destroyRef.onDestroy(() => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('storage', onStorage);
    });
  }

  // ===========================================
  // GRANT ACCESS
  // ===========================================
  grantAccess(mode: 'development' | 'live'): boolean {
    if (!this.isBrowser) {
      return false;
    }

    if (environment.production && mode !== 'live') {
      return false;
    }

    if (!environment.production && mode !== 'development') {
      return false;
    }

    if (mode === 'development' && !REWARDED_AD_CONFIG.developmentSimulationEnabled) {
      return false;
    }

    const date = this.getCurrentDate();
    const record: SingleTipsAccessRecord = { date, mode };

    this.currentDate.set(date);
    this.accessState.set(record);

    try {
      localStorage.setItem(this.storageKey, JSON.stringify(record));
    } catch {
      // Access remains available in memory when storage is unavailable.
    }

    return this.isValidRecord(record, date);
  }

  // ===========================================
  // REFRESH ACCESS
  // ===========================================
  refreshAccess(): void {
    const date = this.getCurrentDate();
    this.currentDate.set(date);

    const record = this.accessState();
    if (record && !this.isValidRecord(record, date)) {
      this.clearAccess();
    }
  }

  // ===========================================
  // RESTORE ACCESS
  // ===========================================
  private restoreAccess(): void {
    if (!this.isBrowser) {
      return;
    }

    const date = this.getCurrentDate();
    this.currentDate.set(date);

    try {
      const stored = localStorage.getItem(this.storageKey);
      if (!stored) {
        this.accessState.set(null);
        return;
      }

      const record: unknown = JSON.parse(stored);

      // Validate the reward independently of temporary free access.
      if (!this.isValidRecord(record, date)) {
        this.clearAccess();
        return;
      }

      this.accessState.set(record);
    } catch {
      this.clearAccess();
    }
  }

  // ===========================================
  // REWARD RECORD VALIDATION
  // ===========================================
  private isValidRecord(
    value: unknown,
    date: string
  ): value is SingleTipsAccessRecord {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const record = value as Partial<SingleTipsAccessRecord>;
    const expectedMode = environment.production ? 'live' : 'development';

    return record.date === date &&
      record.mode === expectedMode &&
      (expectedMode !== 'development' || REWARDED_AD_CONFIG.developmentSimulationEnabled);
  }

  // ===========================================
  // CLEAR ACCESS
  // ===========================================
  clearAccess(): void {
    this.accessState.set(null);

    if (!this.isBrowser) {
      return;
    }

    try {
      localStorage.removeItem(this.storageKey);
    } catch {
      // Browser storage may be unavailable.
    }
  }

  // ===========================================
  // NAIROBI CALENDAR DATE
  // ===========================================
  private getCurrentDate(): string {

    const parts =
      this.dateFormatter.formatToParts(new Date());
  
    const year =
      parts.find(part => part.type === 'year')?.value;
  
    const month =
      parts.find(part => part.type === 'month')?.value;
  
    const day =
      parts.find(part => part.type === 'day')?.value;
  
    return `${year}-${month}-${day}`;
  
  }
}
