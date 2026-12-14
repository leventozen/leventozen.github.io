type JsonLd = Record<string, unknown>;

export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

const AUTHOR_KNOWS_ABOUT = [
  "Security Engineering",
  "Vulnerability Research",
  "Cryptography",
  "Distributed Systems",
  "Linux Networking",
  "Kubernetes",
  "Site Reliability Engineering",
  "Database Recovery",
];

export function getHomeJsonLd({
  siteUrl,
  siteTitle,
  siteDescription,
  authorName,
  sameAs,
}: {
  siteUrl: string;
  siteTitle: string;
  siteDescription: string;
  authorName: string;
  sameAs: string[];
}): JsonLd {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: `${siteUrl}/`,
        name: siteTitle,
        description: siteDescription,
        inLanguage: "en-US",
        publisher: { "@id": `${siteUrl}/#person` },
      },
      {
        "@type": "Person",
        "@id": `${siteUrl}/#person`,
        name: authorName,
        url: `${siteUrl}/about/`,
        jobTitle: "Software Engineer",
        description: siteDescription,
        knowsAbout: AUTHOR_KNOWS_ABOUT,
        sameAs,
      },
    ],
  };
}

export function getAboutJsonLd({
  siteUrl,
  authorName,
  description,
  sameAs,
}: {
  siteUrl: string;
  authorName: string;
  description: string;
  sameAs: string[];
}): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${siteUrl}/about/#profile`,
    url: `${siteUrl}/about/`,
    name: `About ${authorName}`,
    description,
    inLanguage: "en-US",
    mainEntity: {
      "@type": "Person",
      "@id": `${siteUrl}/#person`,
      name: authorName,
      url: `${siteUrl}/about/`,
      jobTitle: "Software Engineer",
      knowsAbout: AUTHOR_KNOWS_ABOUT,
      sameAs,
    },
  };
}

export function getCollectionJsonLd({
  siteUrl,
  pagePath,
  name,
  description,
  items,
}: {
  siteUrl: string;
  pagePath: string;
  name: string;
  description: string;
  items: Array<{ title: string; url: string; datePublished: string }>;
}): JsonLd {
  const url = new URL(pagePath, siteUrl).toString();
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#collection`,
    url,
    name,
    description,
    inLanguage: "en-US",
    isPartOf: { "@id": `${siteUrl}/#website` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: items.map((item, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        url: item.url,
        name: item.title,
      })),
    },
  };
}

export function getBlogPostingJsonLd({
  url,
  headline,
  description,
  datePublished,
  dateModified,
  image,
  authorName,
  siteUrl,
  keywords,
  section,
  wordCount,
  readingTimeMinutes,
  series,
  citations = [],
}: {
  url: string;
  headline: string;
  description: string;
  datePublished: string;
  dateModified?: string;
  image: string;
  authorName: string;
  siteUrl: string;
  keywords: string[];
  section?: string;
  wordCount?: number;
  readingTimeMinutes?: number;
  series?: string;
  citations?: string[];
}): JsonLd {
  const article: Record<string, unknown> = {
    "@type": ["BlogPosting", "TechArticle"],
    "@id": `${url}#article`,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    headline,
    description,
    datePublished,
    dateModified: dateModified || datePublished,
    inLanguage: "en-US",
    image: {
      "@type": "ImageObject",
      url: image,
      width: 1200,
      height: 630,
    },
    author: {
      "@type": "Person",
      "@id": `${siteUrl}/#person`,
      name: authorName,
      url: `${siteUrl}/about/`,
    },
    publisher: {
      "@type": "Person",
      "@id": `${siteUrl}/#person`,
      name: authorName,
    },
    isPartOf: series
      ? {
          "@type": "CreativeWorkSeries",
          name: series,
        }
      : { "@id": `${siteUrl}/#website` },
    keywords,
  };

  if (section) article.articleSection = section;
  if (typeof wordCount === "number" && wordCount > 0) article.wordCount = wordCount;
  if (typeof readingTimeMinutes === "number" && readingTimeMinutes > 0) {
    article.timeRequired = `PT${readingTimeMinutes}M`;
  }
  if (citations.length > 0) article.citation = citations;

  const breadcrumb = {
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: `${siteUrl}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Writing",
        item: `${siteUrl}/blog/`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: headline,
        item: url,
      },
    ],
  };

  return {
    "@context": "https://schema.org",
    "@graph": [article, breadcrumb],
  };
}
