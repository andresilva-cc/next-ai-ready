export interface MiddlewareConfig {
  handlerPath?: string;
  additionalUAs?: RegExp[];
  exclude?: string[];
}

export interface HandlerConfig {
  baseUrl?: string;
  pages?: PageEntry[];
  siteTitle?: string;
  siteDescription?: string;
  turndownRules?: TurndownRule[];
}

export interface PageEntry {
  path: string;
  title: string;
  description?: string;
}

export interface TurndownRule {
  name: string;
  filter: string | string[] | ((node: HTMLElement, options: object) => boolean);
  replacement: (content: string, node: HTMLElement, options: object) => string;
}

export interface ConvertOptions {
  baseUrl?: string;
}

export interface LlmsConfig {
  pages: PageEntry[];
  siteTitle?: string;
  siteDescription?: string;
}
