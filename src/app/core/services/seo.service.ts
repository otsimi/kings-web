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

  // ==========================================
  // SERVICES
  // ==========================================

  private readonly titleService =
    inject(Title);

  private readonly metaService =
    inject(Meta);

  private readonly document =
    inject(DOCUMENT);

  private readonly structuredDataService =
    inject(StructuredDataService);


  // ==========================================
  // SOCIAL IMAGE CONFIGURATION
  // ==========================================

  private readonly socialImageWidth = 1200;

  private readonly socialImageHeight = 630;

  private readonly socialImageType = 'image/png';

  private readonly socialImageAlt =
    'Kings Predictions - Your Game. Our Predictions. Daily Football & Basketball Predictions.';


  // ==========================================
  // UPDATE PAGE METADATA
  // ==========================================

  updatePage(
    path: string,
    maintenanceMode = false
  ): void {

    const metadata =
      Object.prototype.hasOwnProperty.call(
        SEO_PAGE_METADATA,
        path
      )
        ? SEO_PAGE_METADATA[path]
        : DEFAULT_SEO_METADATA;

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


    // ========================================
    // PAGE TITLE
    // ========================================

    this.titleService.setTitle(title);


    // ========================================
    // STANDARD METADATA
    // ========================================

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


    // ========================================
    // CANONICAL URL
    // ========================================

    const canonicalUrl =

      indexable && metadata.canonicalPath

        ? this.buildAbsoluteUrl(
            metadata.canonicalPath
          )

        : null;

    this.updateCanonicalUrl(canonicalUrl);


    // ========================================
    // SOCIAL SHARING RESTRICTIONS
    // ========================================

    if (!indexable) {

      this.clearSocialMetadata();

      return;

    }


    // ========================================
    // OPEN GRAPH METADATA
    // ========================================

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


    // ========================================
    // OPEN GRAPH URL
    // ========================================

    if (canonicalUrl) {

      this.updatePropertyTag(
        'og:url',
        canonicalUrl
      );

    } else {

      this.removePropertyTag('og:url');

    }


    // ========================================
    // TWITTER CARD METADATA
    // ========================================

    this.updateNameTag(
      'twitter:title',
      title
    );

    this.updateNameTag(
      'twitter:description',
      description
    );


    // ========================================
    // SOCIAL SHARING IMAGE
    // ========================================

    const imageUrl =

      SEO_CONFIG.socialImagePath

        ? this.buildAbsoluteUrl(
            SEO_CONFIG.socialImagePath
          )

        : null;

    this.updateSocialImage(imageUrl);

  }


  // ==========================================
  // UPDATE SOCIAL IMAGE
  // ==========================================

  private updateSocialImage(
    imageUrl: string | null
  ): void {

    if (!imageUrl) {

      this.clearSocialImage();

      this.updateNameTag(
        'twitter:card',
        'summary'
      );

      return;

    }


    // OPEN GRAPH IMAGE

    this.updatePropertyTag(
      'og:image',
      imageUrl
    );

    this.updatePropertyTag(
      'og:image:secure_url',
      imageUrl
    );

    this.updatePropertyTag(
      'og:image:type',
      this.socialImageType
    );

    this.updatePropertyTag(
      'og:image:width',
      String(this.socialImageWidth)
    );

    this.updatePropertyTag(
      'og:image:height',
      String(this.socialImageHeight)
    );

    this.updatePropertyTag(
      'og:image:alt',
      this.socialImageAlt
    );


    // TWITTER IMAGE

    this.updateNameTag(
      'twitter:card',
      'summary_large_image'
    );

    this.updateNameTag(
      'twitter:image',
      imageUrl
    );

    this.updateNameTag(
      'twitter:image:alt',
      this.socialImageAlt
    );

  }


  // ==========================================
  // CLEAR SOCIAL IMAGE
  // ==========================================

  private clearSocialImage(): void {

    const properties = [

      'og:image',

      'og:image:secure_url',

      'og:image:type',

      'og:image:width',

      'og:image:height',

      'og:image:alt'

    ];

    properties.forEach(property => {

      this.removePropertyTag(property);

    });

    this.removeNameTag('twitter:image');

    this.removeNameTag('twitter:image:alt');

  }


  // ==========================================
  // CLEAR SOCIAL METADATA
  // ==========================================

  private clearSocialMetadata(): void {

    const properties = [

      'og:title',

      'og:description',

      'og:type',

      'og:site_name',

      'og:locale',

      'og:url'

    ];

    properties.forEach(property => {

      this.removePropertyTag(property);

    });

    this.removeNameTag('twitter:title');

    this.removeNameTag('twitter:description');

    this.removeNameTag('twitter:card');

    this.clearSocialImage();

  }


  // ==========================================
  // STANDARD META TAG
  // ==========================================

  private updateNameTag(
    name: string,
    content: string
  ): void {

    const selector = `name='${name}'`;

    this.metaService.updateTag(
      { name, content },
      selector
    );

    this.removeDuplicateTags(selector);

  }


  // ==========================================
  // OPEN GRAPH META TAG
  // ==========================================

  private updatePropertyTag(
    property: string,
    content: string
  ): void {

    const selector = `property='${property}'`;

    this.metaService.updateTag(
      { property, content },
      selector
    );

    this.removeDuplicateTags(selector);

  }


  // ==========================================
  // REMOVE STANDARD META TAG
  // ==========================================

  private removeNameTag(
    name: string
  ): void {

    this.metaService
      .getTags(`name='${name}'`)
      .forEach(tag => {

        this.metaService.removeTagElement(tag);

      });

  }


  // ==========================================
  // REMOVE OPEN GRAPH META TAG
  // ==========================================

  private removePropertyTag(
    property: string
  ): void {

    this.metaService
      .getTags(`property='${property}'`)
      .forEach(tag => {

        this.metaService.removeTagElement(tag);

      });

  }


  // ==========================================
  // REMOVE DUPLICATE META TAGS
  // ==========================================

  private removeDuplicateTags(
    selector: string
  ): void {

    const tags =
      this.metaService.getTags(selector);

    tags.slice(1).forEach(tag => {

      this.metaService.removeTagElement(tag);

    });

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

        base.pathname !== '/' ||

        base.search ||

        base.hash ||

        base.port ||

        base.hostname === 'localhost' ||

        base.hostname.endsWith('.localhost') ||

        base.hostname === '127.0.0.1' ||

        base.hostname === '[::1]' ||

        !path.startsWith('/') ||

        path.startsWith('//') ||

        path.includes('\\')

      ) {

        return null;

      }

      const url =
        new URL(path, base.origin);

      if (

        url.origin !== base.origin ||

        url.search ||

        url.hash

      ) {

        return null;

      }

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
