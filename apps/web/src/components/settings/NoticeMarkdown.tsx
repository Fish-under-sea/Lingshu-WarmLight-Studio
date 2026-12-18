import { Fragment, type ReactNode } from "react";

/**
 * 极简 Markdown 渲染（仅覆盖合规声明用到的语法）：标题、段落、有序 / 无序列表（含一级缩进）、
 * 围栏代码块、行内 **粗体** 与 `代码`。全部输出为 React 节点，不使用 innerHTML。
 */

type Block =
  | { kind: "heading"; level: 1 | 2 | 3; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "item"; ordered: string | null; indent: boolean; text: string }
  | { kind: "code"; text: string };

function parseBlocks(source: string): Block[] {
  const blocks: Block[] = [];
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  let index = 0;
  while (index < lines.length) {
    const line = lines[index] ?? "";
    if (line.startsWith("```")) {
      const body: string[] = [];
      index += 1;
      while (index < lines.length && !(lines[index] ?? "").startsWith("```")) {
        body.push(lines[index] ?? "");
        index += 1;
      }
      blocks.push({ kind: "code", text: body.join("\n") });
      index += 1;
      continue;
    }
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    const ordered = /^(\s*)(\d+)\.\s+(.*)$/.exec(line);
    const bullet = /^(\s*)[-*]\s+(.*)$/.exec(line);
    if (heading?.[1] && heading[2] !== undefined) {
      blocks.push({ kind: "heading", level: heading[1].length as 1 | 2 | 3, text: heading[2] });
    } else if (ordered?.[2] && ordered[3] !== undefined) {
      blocks.push({ kind: "item", ordered: ordered[2], indent: (ordered[1] ?? "").length > 0, text: ordered[3] });
    } else if (bullet && bullet[2] !== undefined) {
      blocks.push({ kind: "item", ordered: null, indent: (bullet[1] ?? "").length > 0, text: bullet[2] });
    } else if (line.trim()) {
      const previous = blocks[blocks.length - 1];
      // 缩进的续行并入上一条列表项 / 段落
      if (previous && (previous.kind === "item" || previous.kind === "paragraph") && /^\s+/.test(line)) {
        previous.text += ` ${line.trim()}`;
      } else {
        blocks.push({ kind: "paragraph", text: line.trim() });
      }
    }
    index += 1;
  }
  return blocks;
}

function renderInline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className="font-semibold text-ink">
          {renderInline(part.slice(2, -2))}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={index} className="rounded bg-[color-mix(in_srgb,var(--ink-3)_14%,transparent)] px-1 font-mono text-[0.92em]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

export function NoticeMarkdown({ source }: { source: string }) {
  return (
    <div className="flex flex-col gap-2.5 break-words text-label leading-relaxed text-ink-2">
      {parseBlocks(source).map((block, index) => {
        switch (block.kind) {
          case "heading":
            return block.level === 1 ? (
              <h3 key={index} className="text-h3 font-bold text-ink">
                {renderInline(block.text)}
              </h3>
            ) : (
              <h4 key={index} className={block.level === 2 ? "mt-2 text-body font-bold text-ink" : "mt-1 text-label font-bold text-ink"}>
                {renderInline(block.text)}
              </h4>
            );
          case "code":
            return (
              <pre
                key={index}
                className="overflow-x-auto rounded-btn bg-[color-mix(in_srgb,var(--ink-3)_10%,transparent)] p-3 font-mono text-caption leading-snug text-ink-2"
              >
                {block.text}
              </pre>
            );
          case "item":
            return (
              <p key={index} className={block.indent ? "flex gap-2 pl-6" : "flex gap-2"}>
                <span aria-hidden="true" className="shrink-0 font-semibold text-ink-3">
                  {block.ordered ? `${block.ordered}.` : "•"}
                </span>
                <span className="min-w-0">{renderInline(block.text)}</span>
              </p>
            );
          default:
            return <p key={index}>{renderInline(block.text)}</p>;
        }
      })}
    </div>
  );
}
