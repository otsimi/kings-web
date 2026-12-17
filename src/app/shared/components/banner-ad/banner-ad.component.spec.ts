import {
    Component,
    input
  } from '@angular/core';
  
  import {
    ComponentFixture,
    TestBed
  } from '@angular/core/testing';
  
  import { By } from '@angular/platform-browser';
  
  import { BannerAd } from './banner-ad.component';
  
  import {
    AdContainerComponent
  } from '../ad-container/ad-container.component';
  
  
  // =============================================
  // AD CONTAINER TEST STUB
  // =============================================
  
  @Component({
    selector: 'app-ad-container',
    standalone: true,
    template: ''
  })
  class AdContainerStub {
  
    readonly placement =
      input.required<string>();
  
  }
  
  
  // =============================================
  // BANNER ADVERTISEMENT TEST SUITE
  // =============================================
  
  describe('BannerAd', () => {
  
    let fixture: ComponentFixture<BannerAd>;
  
    let component: BannerAd;
  
  
    // ===========================================
    // TEST INITIALIZATION
    // ===========================================
  
    beforeEach(async () => {
  
      await TestBed.configureTestingModule({
  
        imports: [
          BannerAd
        ],
  
        teardown: {
          destroyAfterEach: true
        }
  
      })
  
        .overrideComponent(BannerAd, {
  
          remove: {
            imports: [
              AdContainerComponent
            ]
          },
  
          add: {
            imports: [
              AdContainerStub
            ]
          }
  
        })
  
        .compileComponents();
  
  
      fixture =
        TestBed.createComponent(BannerAd);
  
      component =
        fixture.componentInstance;
  
      fixture.detectChanges();
  
    });
  
  
    // ===========================================
    // COMPONENT CREATION
    // ===========================================
  
    it('should create the banner advertisement component', () => {
  
      expect(component).toBeTruthy();
  
    });
  
  
    // ===========================================
    // AD CONTAINER DELEGATION
    // ===========================================
  
    it('should render exactly one reusable advertisement container', () => {
  
      const containers =
        fixture.debugElement.queryAll(
          By.directive(AdContainerStub)
        );
  
      expect(containers.length).toBe(1);
  
    });
  
  
    it('should delegate the banner placement to the advertisement container', () => {
  
      const container =
        fixture.debugElement.query(
          By.directive(AdContainerStub)
        );
  
      const instance =
        container.componentInstance as AdContainerStub;
  
      expect(instance.placement()).toBe('banner');
  
    });
  
  
    // ===========================================
    // COMPONENT IDENTITY
    // ===========================================
  
    it('should preserve the advertisement container during repeated change detection', () => {
  
      const initialContainer =
        fixture.debugElement.query(
          By.directive(AdContainerStub)
        ).componentInstance;
  
      fixture.detectChanges();
  
      fixture.detectChanges();
  
      const currentContainer =
        fixture.debugElement.query(
          By.directive(AdContainerStub)
        ).componentInstance;
  
      expect(currentContainer)
        .toBe(initialContainer);
  
    });
  
  
    // ===========================================
    // LEGACY PLACEHOLDER PROTECTION
    // ===========================================
  
    it('should not render a separate legacy advertisement placeholder', () => {
  
      const host =
        fixture.nativeElement as HTMLElement;
  
      expect(
        host.querySelector('.ad-placeholder')
      ).toBeNull();
  
      expect(
        host.querySelector('.ad-label')
      ).toBeNull();
  
      expect(
        host.querySelector('.ad-container')
      ).toBeNull();
  
    });
  
  });
  