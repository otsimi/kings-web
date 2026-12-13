import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideRouter } from '@angular/router';

import { App } from './app.component';

import {
  VipEntitlementService
} from './core/services/vip-entitlement.service';

describe('App', () => {

  let fixture: ComponentFixture<App>;

  let component: App;

  let mockVipEntitlementService: Partial<VipEntitlementService>;

  // ==========================================
  // TEST INITIALIZATION
  // ==========================================

  beforeEach(async () => {

    mockVipEntitlementService = {};

    await TestBed.configureTestingModule({

      imports: [
        App
      ],

      providers: [
        provideRouter([]),

        {
          provide: VipEntitlementService,
          useValue: mockVipEntitlementService
        }
      ]

    })
    .overrideComponent(App, {
      set: {
        template: '',
        imports: []
      }
    })
    .compileComponents();

    fixture = TestBed.createComponent(App);

    component = fixture.componentInstance;

    fixture.detectChanges();

  });

  // ==========================================
  // TEST 1: APPLICATION INITIALIZATION
  // ==========================================

  it('should create the application', () => {

    expect(component).toBeTruthy();

  });

  // ==========================================
  // TEST 2: VIP SERVICE INJECTION
  // ==========================================

  it('should inject the VIP entitlement service', () => {

    expect(
      component.vipEntitlementService
    ).toBeTruthy();

  });

  // ==========================================
  // TEST 3: MOCK SERVICE ISOLATION
  // ==========================================

  it('should use the provided mock entitlement service', () => {

    expect(
      component.vipEntitlementService
    ).toBe(
      mockVipEntitlementService as VipEntitlementService
    );

  });

});
