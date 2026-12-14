/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{astro,ts,tsx,js,jsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        body: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        heading: ["Newsreader", "Georgia", "Cambria", "serif"],
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        mono: ["JetBrains Mono", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "monospace"],
      },
      colors: {
        transparent: "transparent",
        current: "currentColor",
        primary: {
          main: "rgb(var(--color-primary-main) / <alpha-value>)",
        },
        text: {
          body: "rgb(var(--color-text-body) / <alpha-value>)",
          bold: "rgb(var(--color-text-bold) / <alpha-value>)",
          heading: "rgb(var(--color-text-heading) / <alpha-value>)",
          muted: "rgb(var(--color-text-muted) / <alpha-value>)",
          code: "rgb(var(--color-text-code) / <alpha-value>)",
          link: "rgb(var(--color-text-link) / <alpha-value>)",
          selection: "rgb(var(--color-text-selection) / <alpha-value>)",
        },
        bg: {
          body: "rgb(var(--color-bg-body) / <alpha-value>)",
          surface: "rgb(var(--color-bg-surface) / <alpha-value>)",
          subtle: "rgb(var(--color-bg-subtle) / <alpha-value>)",
          code: "rgb(var(--color-bg-code) / <alpha-value>)",
          selection: "rgb(var(--color-bg-selection) / <alpha-value>)",
        },
        border: {
          subtle: "rgb(var(--color-border-subtle) / <alpha-value>)",
          strong: "rgb(var(--color-border-strong) / <alpha-value>)",
          code: "rgb(var(--color-border-code) / <alpha-value>)",
        },
      },
      typography: () => ({
        DEFAULT: {
          css: {
            maxWidth: "none",
            "h1, h2, h3, h4, h5": {
              color: "rgb(var(--color-text-heading))",
              fontWeight: "600",
            },
            "code::before": {
              content: "none",
            },
            "code::after": {
              content: "none",
            },
            blockquote: {
              fontStyle: "normal",
              borderLeftWidth: "3px",
              borderLeftColor: "rgb(var(--color-primary-main))",
              backgroundColor: "rgb(var(--color-bg-subtle))",
              borderRadius: "0 0.5rem 0.5rem 0",
              padding: "1rem 1.25rem",
              marginTop: "1.5rem",
              marginBottom: "1.5rem",
              color: "rgb(var(--color-text-body))",
            },
            "blockquote p:first-of-type": {
              marginTop: "0",
            },
            "blockquote p:last-of-type": {
              marginBottom: "0",
            },
            "blockquote p:first-of-type::before": {
              content: "none",
            },
            "blockquote p:last-of-type::after": {
              content: "none",
            },
          },
        },
        sleek: {
          css: {
            "--tw-prose-body": "rgb(var(--color-text-body))",
            "--tw-prose-headings": "rgb(var(--color-text-heading))",
            "--tw-prose-lead": "rgb(var(--color-text-muted))",
            "--tw-prose-links": "rgb(var(--color-text-link))",
            "--tw-prose-bold": "rgb(var(--color-text-bold))",
            "--tw-prose-counters": "rgb(var(--color-text-muted))",
            "--tw-prose-bullets": "rgb(var(--color-border-strong))",
            "--tw-prose-hr": "rgb(var(--color-border-subtle))",
            "--tw-prose-quotes": "rgb(var(--color-text-body))",
            "--tw-prose-quote-borders": "rgb(var(--color-primary-main))",
            "--tw-prose-captions": "rgb(var(--color-text-muted))",
            "--tw-prose-code": "rgb(var(--color-text-code))",
            "--tw-prose-pre-code": "#e6edf3",
            "--tw-prose-pre-bg": "#0d1117",
            "--tw-prose-th-borders": "rgb(var(--color-border-strong))",
            "--tw-prose-td-borders": "rgb(var(--color-border-subtle))",
          },
        },
      }),
    },
  },
  plugins: [require("@tailwindcss/typography")],
};
