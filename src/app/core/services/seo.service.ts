import {
    Injectable,
    inject
  } from '@angular/core';
  
  import { DOCUMENT } from '@angular/common';
  
  import {
    Meta,
    Title
  } from '@angular/platform-browser';
  
  import {
    SEO_CONFIG,
    SEO_PAGE_METADATA,
    DEFAULT_SEO_METADATA
  } from './constants/seo.config';

  import {
    StructuredDataService
  } from './structured-data.service';
  
  import type {
    SeoMetadata
  } from './models/seo.model';
  
  
  @Injectable({
    providedIn: 'root'
  })
  export class SeoService {
  
    private readonly titleService =
      inject(Title);
  
    private readonly metaService =
      inject(Meta);
  
    private readonly document =
      inject(DOCUMENT);
  
      private readonly structuredDataService =
  inject(StructuredDataService);
  
    // ==========================================
    // UPDATE PAGE METADATA
    // ==========================================
  
    updatePage(
        path: string,
        maintenanceMode = false
      ): void {
      
        const metadata =
          SEO_PAGE_METADATA[path] ??
          DEFAULT_SEO_METADATA;
      
        this.applyMetadata(
          metadata,
          maintenanceMode
        );
      
        this.structuredDataService.updatePage(
          path,
          maintenanceMode
        );
      
      }
  
  
    // ==========================================
    // APPLY METADATA
    // ==========================================
  
    private applyMetadata(
      metadata: SeoMetadata,
      maintenanceMode: boolean
    ): void {
  
      const indexable =
        metadata.indexable &&
        !maintenanceMode;
  
      const title = maintenanceMode
  
        ? 'Scheduled Maintenance | Kings Predictions'
  
        : metadata.title;
  
      const description = maintenanceMode
  
        ? 'Kings Predictions is temporarily unavailable during maintenance. Please check again later.'
  
        : metadata.description;
  
  
      // PAGE TITLE
  
      this.titleService.setTitle(title);
  
  
      // STANDARD METADATA
  
      this.updateNameTag(
        'description',
        description
      );
  
      this.updateNameTag(
        'robots',
        indexable
          ? 'index, follow'
          : 'noindex, follow'
      );
  
  
      // OPEN GRAPH
  
      this.updatePropertyTag(
        'og:title',
        title
      );
  
      this.updatePropertyTag(
        'og:description',
        description
      );
  
      this.updatePropertyTag(
        'og:type',
        'website'
      );
  
      this.updatePropertyTag(
        'og:site_name',
        SEO_CONFIG.siteName
      );
  
      this.updatePropertyTag(
        'og:locale',
        SEO_CONFIG.locale
      );
  
  
      // SOCIAL SHARING
  
      this.updateNameTag(
        'twitter:title',
        title
      );
  
      this.updateNameTag(
        'twitter:description',
        description
      );
  
  
      // CANONICAL URL
  
      const canonicalUrl =
  
        indexable && metadata.canonicalPath
  
          ? this.buildAbsoluteUrl(
              metadata.canonicalPath
            )
  
          : null;
  
      this.updateCanonicalUrl(canonicalUrl);
  
  
      // OPEN GRAPH URL
  
      if (canonicalUrl) {
  
        this.updatePropertyTag(
          'og:url',
          canonicalUrl
        );
  
      } else {
  
        this.metaService.removeTag(
          "property='og:url'"
        );
  
      }
  
  
      // SOCIAL SHARING IMAGE
  
      const imageUrl =
  
        SEO_CONFIG.socialImagePath
  
          ? this.buildAbsoluteUrl(
              SEO_CONFIG.socialImagePath
            )
  
          : null;
  
      if (imageUrl) {
  
        this.updatePropertyTag(
          'og:image',
          imageUrl
        );
  
        this.updateNameTag(
          'twitter:image',
          imageUrl
        );
  
        this.updateNameTag(
          'twitter:card',
          'summary_large_image'
        );
  
      } else {
  
        this.metaService.removeTag(
          "property='og:image'"
        );
  
        this.metaService.removeTag(
          "name='twitter:image'"
        );
  
        this.updateNameTag(
          'twitter:card',
          'summary'
        );
  
      }
  
    }
  
  
    // ==========================================
    // STANDARD META TAG
    // ==========================================
  
    private updateNameTag(
      name: string,
      content: string
    ): void {
  
      this.metaService.updateTag(
        { name, content },
        `name='${name}'`
      );
  
    }
  
  
    // ==========================================
    // OPEN GRAPH META TAG
    // ==========================================
  
    private updatePropertyTag(
      property: string,
      content: string
    ): void {
  
      this.metaService.updateTag(
        { property, content },
        `property='${property}'`
      );
  
    }
  
  
    // ==========================================
    // BUILD ABSOLUTE URL
    // ==========================================
  
    private buildAbsoluteUrl(
      path: string
    ): string | null {
  
      if (!SEO_CONFIG.siteUrl.trim()) {
        return null;
      }
  
      try {
  
        const base =
          new URL(SEO_CONFIG.siteUrl);
  
        if (
          base.protocol !== 'https:' ||
          base.username ||
          base.password ||
          !path.startsWith('/') ||
          path.startsWith('//')
        ) {
          return null;
        }
  
        const url =
          new URL(path, base.origin);
  
        if (url.origin !== base.origin) {
          return null;
        }
  
        url.search = '';
        url.hash = '';
  
        return url.href;
  
      } catch {
  
        return null;
  
      }
  
    }
  
  
    // ==========================================
    // CANONICAL LINK MANAGEMENT
    // ==========================================
  
    private updateCanonicalUrl(
      url: string | null
    ): void {
  
      const existingLinks =
  
        this.document.head.querySelectorAll(
          'link[rel="canonical"]'
        );
  
      if (!url) {
  
        existingLinks.forEach(
          link => link.remove()
        );
  
        return;
  
      }
  
      const canonical =
  
        existingLinks.item(0) ??
  
        this.document.createElement('link');
  
      canonical.setAttribute(
        'rel',
        'canonical'
      );
  
      canonical.setAttribute(
        'href',
        url
      );
  
      if (!canonical.parentNode) {
  
        this.document.head.appendChild(
          canonical
        );
  
      }
  
      existingLinks.forEach((link, index) => {
  
        if (index > 0) {
          link.remove();
        }
  
      });
  
    }
  
  }