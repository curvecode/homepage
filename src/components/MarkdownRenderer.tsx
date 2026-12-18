import { isValidElement, ReactNode, useEffect, useId, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useTheme } from '../utils/theme';

let lastMermaidTheme: 'neutral' | 'dark' | null = null;
let mermaidRenderSeq = 0;

interface MermaidDiagramProps {
  code: string;
}

function MermaidDiagram({ code }: MermaidDiagramProps) {
  const reactId = useId();
  const { isDark } = useTheme();
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const trimmed = code.trim();
    if (!trimmed) {
      setSvg('');
      setError('');
      return;
    }

    let cancelled = false;
    const targetTheme: 'neutral' | 'dark' = isDark ? 'dark' : 'neutral';

    const timer = window.setTimeout(async () => {
      try {
        const mermaidModule = await import('mermaid');
        const mermaid = mermaidModule.default;

        if (lastMermaidTheme !== targetTheme) {
          mermaid.initialize({
            startOnLoad: false,
            theme: targetTheme,
            securityLevel: 'strict',
            fontFamily: 'Plus Jakarta Sans, sans-serif',
          });
          lastMermaidTheme = targetTheme;
        }

        const safeBase = reactId.replace(/[^a-zA-Z0-9]/g, '');
        const renderId = `mmd-${safeBase}-${++mermaidRenderSeq}`;
        const result = await mermaid.render(renderId, trimmed);

        if (!cancelled) {
          setSvg(result.svg);
          setError('');
        }
      } catch (err) {
        if (!cancelled) {
          setSvg('');
          setError(
            err instanceof Error
              ? err.message
              : 'Cú pháp Mermaid chưa hợp lệ.',
          );
        }
      }
    }, 150);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [code, reactId, isDark]);

  if (error) {
    return (
      <div className="my-4 rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/60 dark:bg-amber-950/30">
        <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
          Chưa thể vẽ sơ đồ Mermaid: {error}
        </p>
        <pre className="mt-2 overflow-x-auto rounded-lg bg-[#111315] p-3 text-xs text-zinc-100 dark:bg-[#0B0D0F]">
          <code>{code}</code>
        </pre>
      </div>
    );
  }

  if (!svg) {
    return (
      <div
        className="my-4 flex h-32 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-xs text-zinc-500 animate-pulse dark:border-zinc-800 dark:bg-[#14171B] dark:text-zinc-400"
        aria-busy="true"
      >
        Đang dựng sơ đồ Mermaid...
      </div>
    );
  }

  return (
    <div
      className="my-5 flex justify-center overflow-x-auto rounded-xl border border-zinc-200 bg-white p-4 [&>svg]:h-auto [&>svg]:max-w-full dark:border-zinc-800 dark:bg-[#14171B]"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

function extractMermaidCodeFromPre(children: ReactNode): string | null {
  const childArray = Array.isArray(children) ? children : [children];
  if (childArray.length !== 1) return null;
  const onlyChild = childArray[0];
  if (!isValidElement<{ className?: string; children?: ReactNode }>(onlyChild)) {
    return null;
  }
  const className = onlyChild.props.className || '';
  if (!/\blanguage-mermaid\b/i.test(className)) {
    return null;
  }
  return String(onlyChild.props.children ?? '').replace(/\n$/, '');
}

export function MarkdownRenderer({
  content,
  className = '',
}: MarkdownRendererProps) {
  return (
    <div className={`markdown-body ${className}`.trim()}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre({ children, ...props }) {
            const mermaidCode = extractMermaidCodeFromPre(children);
            if (mermaidCode !== null) {
              return <MermaidDiagram code={mermaidCode} />;
            }
            return <pre {...props}>{children}</pre>;
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
