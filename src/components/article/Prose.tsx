import { Fragment, useState, type ReactNode } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import type { Block, Inline } from '../../lib/markdown';
import { isInternalRouteHref, navigateTo } from '../../lib/router';

type HeadingBlock = Extract<Block, { kind: 'heading' }>;

function renderInline(nodes: readonly Inline[], externalLabel: string): ReactNode {
  return nodes.map((node, i) => {
    switch (node.kind) {
      case 'text':
        return <Fragment key={i}>{node.text}</Fragment>;
      case 'code':
        return <code key={i}>{node.text}</code>;
      case 'strong':
        return <strong key={i}>{renderInline(node.children, externalLabel)}</strong>;
      case 'em':
        return <em key={i}>{renderInline(node.children, externalLabel)}</em>;
      case 'link': {
        const outside = node.href.startsWith('https://');
        const internal = !outside && isInternalRouteHref(node.href);
        return (
          <a
            key={i}
            href={node.href}
            target={outside ? '_blank' : undefined}
            rel={outside ? 'noreferrer noopener' : undefined}
            data-no-hold="true"
            onClick={(event) => {
              if (
                internal &&
                !event.metaKey &&
                !event.ctrlKey &&
                !event.shiftKey &&
                !event.altKey &&
                event.button === 0
              ) {
                event.preventDefault();
                navigateTo(node.href);
              }
            }}
          >
            {renderInline(node.children, externalLabel)}
            {outside ? (
              <>
                <ExternalLink className="ml-1 inline h-3 w-3 align-baseline opacity-70" />
                <span className="sr-only"> ({externalLabel})</span>
              </>
            ) : null}
          </a>
        );
      }
    }
  });
}

function textOf(nodes: readonly Inline[]): string {
  return nodes.map((node) => ('children' in node ? textOf(node.children) : node.text)).join('');
}

function CodeBlock({
  lang,
  text,
  copyLabel,
  copiedLabel,
}: {
  lang: string;
  text: string;
  copyLabel: string;
  copiedLabel: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="prose-code-card vision-tile my-6 overflow-hidden rounded-2xl" data-no-hold="true">
      <div className="vision-divider flex items-center justify-between border-b px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-pearl-indigo/75" />
          <span className="h-2 w-2 rounded-full bg-pearl-violet/75" />
          <span className="h-2 w-2 rounded-full bg-pearl-cyan/85" />
          {lang ? (
            <span className="ml-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-pearl-cyan">
              {lang}
            </span>
          ) : null}
        </div>
        <button
          type="button"
          data-no-hold="true"
          onClick={() => void handleCopy()}
          className="vision-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold text-pearl-steel transition-colors hover:border-pearl-cyan/50 hover:text-pearl-cyan"
        >
          {copied ? <Check className="h-3 w-3 text-pearl-cyan" /> : <Copy className="h-3 w-3" />}
          <span>{copied ? copiedLabel : copyLabel}</span>
        </button>
      </div>
      <pre className="overflow-x-auto px-4 py-4 font-mono text-[13px] leading-relaxed text-pearl-ink sm:px-5">
        <code>{text}</code>
      </pre>
    </div>
  );
}

interface ProseLabels {
  external: string;
  table: string;
  copy: string;
  copied: string;
}

function renderBlock(item: Block, key: number, labels: ProseLabels): ReactNode {
  switch (item.kind) {
    case 'heading':
      return (
        <h3 key={key} id={item.id}>
          {renderInline(item.content, labels.external)}
        </h3>
      );
    case 'paragraph':
      return <p key={key}>{renderInline(item.content, labels.external)}</p>;
    case 'list': {
      const List = item.ordered ? 'ol' : 'ul';
      return (
        <List key={key}>
          {item.items.map((entry, i) => (
            <li key={i}>{renderInline(entry, labels.external)}</li>
          ))}
        </List>
      );
    }
    case 'quote':
      return (
        <blockquote key={key}>
          <p>{renderInline(item.content, labels.external)}</p>
        </blockquote>
      );
    case 'code':
      return (
        <CodeBlock
          key={key}
          lang={item.lang}
          text={item.text}
          copyLabel={labels.copy}
          copiedLabel={labels.copied}
        />
      );
    case 'table':
      return (
        <div
          key={key}
          className="prose-table-wrap vision-tile my-6 overflow-x-auto rounded-2xl"
          role="region"
          aria-label={`${labels.table}: ${item.head.map(textOf).join(', ')}`}
          tabIndex={0}
          data-no-hold="true"
        >
          <table>
            <thead>
              <tr>
                {item.head.map((cell, i) => (
                  <th key={i} scope="col">
                    {renderInline(cell, labels.external)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {item.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (
                    <td key={c}>{renderInline(cell, labels.external)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

export function Prose({ blocks, labels }: { blocks: readonly Block[]; labels: ProseLabels }) {
  const intro: Block[] = [];
  const sections: { heading: HeadingBlock; body: Block[] }[] = [];

  for (const item of blocks) {
    if (item.kind === 'heading' && item.level === 2) {
      sections.push({ heading: item, body: [] });
    } else {
      const current = sections[sections.length - 1];
      (current ? current.body : intro).push(item);
    }
  }

  return (
    <div className="prose-article">
      {intro.map((item, i) => renderBlock(item, i, labels))}
      {sections.map(({ heading, body }) => (
        <section key={heading.id} id={heading.id} className="scroll-mt-28">
          <h2>{renderInline(heading.content, labels.external)}</h2>
          {body.map((item, i) => renderBlock(item, i, labels))}
        </section>
      ))}
    </div>
  );
}
