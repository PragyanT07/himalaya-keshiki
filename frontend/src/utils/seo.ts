import { useEffect } from 'react';

export interface DocumentHeadOptions {
  canonicalPath?: string;
  ogType?: 'website' | 'article';
  imageUrl?: string;
  jsonLd?: Record<string, unknown> | null;
}

function upsertMeta(selector: string, attrs: Record<string, string>, content: string) {
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v);
    }
    document.head.appendChild(el);
  }
  el.content = content;
}

export function useDocumentHead(
  title: string,
  description?: string,
  options?: DocumentHeadOptions,
): void {
  const jsonLdStr = options?.jsonLd ? JSON.stringify(options.jsonLd) : '';
  const canonicalPath = options?.canonicalPath;
  const ogType = options?.ogType ?? 'website';
  const imageUrl = options?.imageUrl;

  useEffect(() => {
    document.title = title;

    const origin =
      typeof window !== 'undefined' && window.location.hostname.includes('himalayakeshiki.com')
        ? 'https://himalayakeshiki.com'
        : typeof window !== 'undefined'
          ? window.location.origin
          : 'https://himalayakeshiki.com';

    const path =
      canonicalPath ??
      (typeof window !== 'undefined' ? window.location.pathname || '/' : '/');
    const canonicalUrl = `${origin}${path === '/' ? '/' : path.replace(/\/+$/, '')}`;

    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonicalUrl;

    if (description) {
      upsertMeta('meta[name="description"]', { name: 'description' }, description);
      upsertMeta('meta[property="og:description"]', { property: 'og:description' }, description);
      upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description' }, description);
    }

    upsertMeta('meta[property="og:title"]', { property: 'og:title' }, title);
    upsertMeta('meta[property="og:url"]', { property: 'og:url' }, canonicalUrl);
    upsertMeta('meta[property="og:type"]', { property: 'og:type' }, ogType);
    upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name' }, 'Himalaya Keshiki');
    upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card' }, 'summary_large_image');
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title' }, title);

    if (imageUrl) {
      const absImage = imageUrl.startsWith('http') ? imageUrl : `${origin}${imageUrl}`;
      upsertMeta('meta[property="og:image"]', { property: 'og:image' }, absImage);
      upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image' }, absImage);
    }

    const existingScript = document.querySelector<HTMLScriptElement>('script[data-hk-seo="true"]');
    if (jsonLdStr) {
      const script = existingScript ?? document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-hk-seo', 'true');
      script.textContent = jsonLdStr;
      if (!existingScript) {
        document.head.appendChild(script);
      }
    } else if (existingScript) {
      existingScript.remove();
    }
  }, [title, description, canonicalPath, ogType, imageUrl, jsonLdStr]);
}
