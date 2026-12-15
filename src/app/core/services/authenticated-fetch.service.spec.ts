import { TestBed } from '@angular/core/testing';

import { AuthenticatedFetchService } from './authenticated-fetch.service';

describe('AuthenticatedFetchService', () => {
  let service: AuthenticatedFetchService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AuthenticatedFetchService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
