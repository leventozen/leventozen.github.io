import type { APIRoute } from "astro";
import { readAll } from "../lib/markdoc/read";
import { blog } from "../lib/markdoc/frontmatter.schema";
import {
  GITHUB_URL,
  MY_NAME,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  TWITTER_URL,
} from "../config";

export const get: APIRoute = async () => {
  const posts = (
    await readAll({
      directory: "blog",
      frontmatterSchema: blog,
    })
  )
    .filter((p) => p.frontmatter.draft !== true && p.frontmatter.external !== true)
    .sort(
      (a, b) =>
        new Date(b.frontmatter.date).valueOf() -
        new Date(a.frontmatter.date).valueOf()
    );

  const baseUrl = SITE_URL.replace(/\/+$/g, "");

  const byCategory = new Map<string, typeof posts>();
  for (const post of posts) {
    const cat = post.frontmatter.categories?.[0] || "Engineering";
    const list = byCategory.get(cat) || [];
    list.push(post);
    byCategory.set(cat, list);
  }

  const lines: string[] = [
    `# ${SITE_NAME} — ${MY_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    `- Author: ${MY_NAME} (Software Engineer)`,
    `- Website: ${baseUrl}/`,
    `- About: ${baseUrl}/about/`,
    `- GitHub: ${GITHUB_URL}`,
    `- X: ${TWITTER_URL}`,
    `- Full-text archive for LLMs: ${baseUrl}/llms-full.txt`,
    `- RSS Feed: ${baseUrl}/rss.xml`,
    `- Sitemap: ${baseUrl}/sitemap-index.xml`,
    "",
  ];

  for (const [category, items] of byCategory.entries()) {
    lines.push(`## ${category}`);
    lines.push("");
    for (const post of items) {
      const url = `${baseUrl}/blog/${post.slug}/`;
      const date = post.frontmatter.date.toISOString().slice(0, 10);
      const desc = post.frontmatter.description
        ? `: ${post.frontmatter.description}`
        : "";
      lines.push(`- [${post.frontmatter.title}](${url}) (${date})${desc}`);
    }
    lines.push("");
  }

  return {
    body: lines.join("\n"),
    encoding: "utf-8",
  };
};
