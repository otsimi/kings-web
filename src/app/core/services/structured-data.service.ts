import {
    Injectable,
    inject
  } from '@angular/core';
  
  import { DOCUMENT } from '@angular/common';
  
  import {
    SEO_CONFIG,
    SEO_PAGE_METADATA
  } from './constants/seo.config';
  
  
  @Injectable({
    providedIn: 'root'
  })
  export class StructuredDataService {
  
    private readonly document =
      inject(DOCUMENT);
  
    private readonly scriptId =
      'kings-structured-data';
  
  
    // ==========================================
    // UPDATE STRUCTURED DATA
    // ==========================================
  
    updatePage(
      path: string,
      maintenanceMode = false
    ): void {
  
      const metadata =
        SEO_PAGE_METADATA[path];
  
      if (
        maintenanceMode ||
        !metadata?.indexable ||
        !metadata.canonicalPath
      ) {
        this.clear();
        return;
      }
  
      const siteUrl = this.getSiteUrl();
  
      if (!siteUrl) {
        this.clear();
        return;
      }
  
      let pageUrl: URL;
  
      try {
  
        const canonicalPath =
          metadata.canonicalPath;
  
        if (
          !canonicalPath.startsWith('/') ||
          canonicalPath.startsWith('//')
        ) {
          this.clear();
          return;
        }
  
        pageUrl = new URL(
          canonicalPath,
          siteUrl
        );
  
        if (
          pageUrl.origin !== new URL(siteUrl).origin ||
          pageUrl.search ||
          pageUrl.hash
        ) {
          this.clear();
          return;
        }
  
      } catch {
  
        this.clear();
        return;
  
      }
  
  
      // ========================================
      // ENTITY IDENTIFIERS
      // ========================================
  
      const organizationId =
        `${siteUrl}#organization`;
  
      const websiteId =
        `${siteUrl}#website`;
  
      const webpageId =
        `${pageUrl.href}#webpage`;
  
  
      // ========================================
      // STRUCTURED DATA GRAPH
      // ========================================
  
      const structuredData = {
  
        '@context': 'https://schema.org',
  
        '@graph': [
  
          // ORGANIZATION
  
          {
  
            '@type': 'Organization',
  
            '@id': organizationId,
  
            name: SEO_CONFIG.siteName,
  
            url: siteUrl
  
          },
  
          // WEBSITE
  
          {
  
            '@type': 'WebSite',
  
            '@id': websiteId,
  
            name: SEO_CONFIG.siteName,
  
            url: siteUrl,
  
            description:
              SEO_CONFIG.defaultDescription,
  
            inLanguage: 'en-KE',
  
            publisher: {
  
              '@id': organizationId
  
            }
  
          },
  
          // WEBPAGE
  
          {
  
            '@type': 'WebPage',
  
            '@id': webpageId,
  
            url: pageUrl.href,
  
            name: metadata.title,
  
            description:
              metadata.description,
  
            inLanguage: 'en-KE',
  
            isPartOf: {
  
              '@id': websiteId
  
            }
  
          }
  
        ]
  
      };
  
      this.writeStructuredData(
        structuredData
      );
  
    }
  
  
    // ==========================================
    // VALIDATE PRODUCTION SITE URL
    // ==========================================
  
    private getSiteUrl(): string | null {
  
      if (!SEO_CONFIG.siteUrl.trim()) {
        return null;
      }
  
      try {
  
        const url =
          new URL(SEO_CONFIG.siteUrl);
  
        if (
          url.protocol !== 'https:' ||
          url.username ||
          url.password ||
          url.pathname !== '/' ||
          url.search ||
          url.hash ||
          url.port ||
          url.hostname === 'localhost' ||
          url.hostname.endsWith('.localhost') ||
          url.hostname === '127.0.0.1' ||
          url.hostname === '[::1]'
        ) {
          return null;
        }
  
        return `${url.origin}/`;
  
      } catch {
  
        return null;
  
      }
  
    }
  
  
    // ==========================================
    // WRITE JSON-LD
    // ==========================================
  
    private writeStructuredData(
      data: object
    ): void {
  
      const existing =
        this.document.getElementById(
          this.scriptId
        );
  
      if (
        existing &&
        existing.tagName !== 'SCRIPT'
      ) {
        return;
      }
  
      const script =
  
        existing ??
  
        this.document.createElement('script');
  
      script.setAttribute(
        'id',
        this.scriptId
      );
  
      script.setAttribute(
        'type',
        'application/ld+json'
      );
  
      script.textContent =
        JSON.stringify(data)
          .replace(/</g, '\\u003c');
  
      if (!script.parentNode) {
  
        this.document.head.appendChild(
          script
        );
  
      }
  
    }
  
  
    // ==========================================
    // REMOVE STRUCTURED DATA
    // ==========================================
  
    clear(): void {
  
      const script =
        this.document.getElementById(
          this.scriptId
        );
  
      if (
        script?.tagName === 'SCRIPT' &&
        script.getAttribute('type') ===
          'application/ld+json'
      ) {
        script.remove();
      }
  
    }
  
  }
  