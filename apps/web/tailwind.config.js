/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "var(--text-primary)",
          2: "var(--text-secondary)",
          3: "var(--text-muted)"
        },
        accent: {
          DEFAULT: "var(--accent)",
          2: "var(--accent-2)",
          soft: "var(--accent-soft)",
          on: "var(--on-accent)"
        },
        ok: "var(--status-success)",
        warn: "var(--status-warning)",
        danger: "var(--status-danger)"
      },
      // 文字用的强调色单独加深 / 提亮，保证在最坏光斑背景下也 ≥ 4.5:1（见 scripts/check-contrast.mjs）
      textColor: {
        accent: {
          DEFAULT: "var(--accent-ink)",
          2: "var(--accent-2)",
          on: "var(--on-accent)"
        }
      },
      fontFamily: {
        sans: "var(--font-sans)"
      },
      fontSize: {
        h1: "var(--fs-h1)",
        h2: "var(--fs-h2)",
        h3: "var(--fs-h3)",
        body: "var(--fs-body)",
        label: "var(--fs-label)",
        caption: "var(--fs-caption)"
      },
      borderRadius: {
        card: "var(--radius-card)",
        btn: "var(--radius-btn)",
        pill: "9999px"
      },
      minHeight: {
        tap: "var(--tap-min)",
        btn: "var(--btn-h)",
        "btn-primary": "var(--btn-h-primary)"
      },
      minWidth: {
        tap: "var(--tap-min)"
      }
    }
  },
  plugins: []
};
