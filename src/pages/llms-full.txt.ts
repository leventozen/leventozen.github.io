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

  const sections: string[] = [
    `# ${SITE_NAME} — Complete Article Archive`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    `Author: ${MY_NAME} | Website: ${baseUrl}/ | GitHub: ${GITHUB_URL} | X: ${TWITTER_URL}`,
    "",
    "---",
    "",
  ];

  for (const post of posts) {
    const url = `${baseUrl}/blog/${post.slug}/`;
    const date = post.frontmatter.date.toISOString().slice(0, 10);
    const categories = (post.frontmatter.categories ?? []).join(", ");
    const tags = (post.frontmatter.tags ?? []).join(", ");

    sections.push(`# ${post.frontmatter.title}`);
    sections.push("");
    sections.push(`- Canonical URL: ${url}`);
    sections.push(`- Published: ${date}`);
    if (categories) sections.push(`- Category: ${categories}`);
    if (tags) sections.push(`- Tags: ${tags}`);
    if (post.frontmatter.series) {
      sections.push(
        `- Series: ${post.frontmatter.series}${
          post.frontmatter.seriesPart ? ` (Part ${post.frontmatter.seriesPart})` : ""
        }`
      );
    }
    if (post.frontmatter.description) {
      sections.push(`- Summary: ${post.frontmatter.description}`);
    }
    sections.push("");
    sections.push(post.rawContent.trim());
    sections.push("");

    if (post.frontmatter.references && post.frontmatter.references.length > 0) {
      sections.push("## References");
      sections.push("");
      for (const ref of post.frontmatter.references) {
        sections.push(`- [${ref.title}](${ref.url})${ref.note ? ` — ${ref.note}` : ""}`);
      }
      sections.push("");
    }

    sections.push("---");
    sections.push("");
  }

  return {
    body: sections.join("\n"),
    encoding: "utf-8",
  };
};
