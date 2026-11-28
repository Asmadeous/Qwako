import { useEffect } from 'react';

export const SITE_NAME = 'TG-Homes';
// The default description, kept the same as index.html's.
const DESCRIPTION = 'TG-Homes: holiday homes in Kenya, booked directly with the owner.';
const SHARE_IMAGE = '/og-image.png';

// About 160 characters, ending on a whole word.
const shorten = (text, max = 160) => {
  const flat = text.replace(/\s+/g, ' ').trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.]$/, '')}…`;
};

export const absoluteUrl = (url) => (url ? new URL(url, window.location.origin).href : undefined);

const setMeta = (attribute, key, content) => {
  let tag = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!content) {
    tag?.remove();
    return;
  }
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attribute, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
};

const setCanonical = (href) => {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    link?.remove();
    return;
  }
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = href;
};

const setStructuredData = (json) => {
  let script = document.getElementById('page-structured-data');
  if (!json) {
    script?.remove();
    return;
  }
  if (!script) {
    script = document.createElement('script');
    script.id = 'page-structured-data';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = json;
};

// Keeps search engines out of account and sign-in pages.
export const setNoIndex = (noindex) => setMeta('name', 'robots', noindex ? 'noindex, nofollow' : null);

// While a page is shown: its title, description, sharing preview, canonical
// address and structured data (schema.org JSON-LD) for search engines.
// `title` gets " | TG-Homes" added; `fullTitle` is used as it is.
export const usePageMeta = ({ title, fullTitle, description, image, structuredData } = {}) => {
  const json = structuredData ? JSON.stringify(structuredData) : '';

  useEffect(() => {
    const pageTitle = fullTitle || (title ? `${title} | ${SITE_NAME}` : SITE_NAME);
    const text = description ? shorten(description) : DESCRIPTION;
    const url = absoluteUrl(window.location.pathname);

    document.title = pageTitle;
    setMeta('name', 'description', text);
    setMeta('property', 'og:title', pageTitle);
    setMeta('property', 'og:description', text);
    setMeta('property', 'og:image', absoluteUrl(image || SHARE_IMAGE));
    setMeta('property', 'og:url', url);
    setCanonical(url);
    setStructuredData(json);

    return () => {
      document.title = SITE_NAME;
      setMeta('name', 'description', DESCRIPTION);
      setMeta('property', 'og:title', SITE_NAME);
      setMeta('property', 'og:description', DESCRIPTION);
      setMeta('property', 'og:image', absoluteUrl(SHARE_IMAGE));
      setMeta('property', 'og:url', null);
      setCanonical(null);
      setStructuredData('');
    };
  }, [title, fullTitle, description, image, json]);
};

// The business, for the home page's structured data.
export const organizationData = () => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      name: SITE_NAME,
      url: absoluteUrl('/'),
      logo: absoluteUrl('/android-chrome-512x512.png'),
    },
    { '@type': 'WebSite', name: SITE_NAME, url: absoluteUrl('/') },
  ],
});
