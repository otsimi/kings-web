export interface SeoMetadata {

    readonly title: string;
  
    readonly description: string;
  
    readonly indexable: boolean;
  
    readonly canonicalPath?: string;
  
  }
  
  export interface SeoSiteConfig {
  
    readonly siteName: string;
  
    readonly siteUrl: string;
  
    readonly locale: string;
  
    readonly defaultDescription: string;
  
    readonly socialImagePath: string;
  
  }