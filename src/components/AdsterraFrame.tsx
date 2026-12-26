import { useMemo } from 'react';

interface ParsedAdUnit {
  key: string;
  width: number;
  height: number;
  scriptSrc: string;
}

/**
 * Extracts validated Adsterra `atOptions` parameters and an HTTPS script URL
 * without ever injecting raw HTML into the host document.
 */
export function parseAdsterraBannerCode(raw: string): ParsedAdUnit | null {
  if (!raw || typeof raw !== 'string') return null;

  const keyMatch = raw.match(/['"]?key['"]?\s*:\s*['"]([a-zA-Z0-9_-]{8,64})['"]/);
  const widthMatch = raw.match(/['"]?width['"]?\s*:\s*(\d{2,4})/);
  const heightMatch = raw.match(/['"]?height['"]?\s*:\s*(\d{2,4})/);
  const srcMatch = raw.match(/src\s*=\s*['"](https:\/\/[^'"\s<>]+)['"]/i);

  if (!keyMatch || !srcMatch) return null;

  let scriptUrl: URL;
  try {
    scriptUrl = new URL(srcMatch[1]);
  } catch {
    return null;
  }
  if (scriptUrl.protocol !== 'https:') return null;

  const width = Math.max(120, Math.min(970, Number(widthMatch?.[1]) || 728));
  const height = Math.max(50, Math.min(600, Number(heightMatch?.[1]) || 90));

  return {
    key: keyMatch[1],
    width,
    height,
    scriptSrc: scriptUrl.toString(),
  };
}

interface AdsterraFrameProps {
  code: string;
  title?: string;
  className?: string;
}

export function AdsterraFrame({
  code,
  title = 'Advertisement',
  className = '',
}: AdsterraFrameProps) {
  const unit = useMemo(() => parseAdsterraBannerCode(code), [code]);

  const srcDoc = useMemo(() => {
    if (!unit) return '';
    const safeKey = JSON.stringify(unit.key);
    const safeSrc = unit.scriptSrc
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        overflow: hidden;
        background: transparent;
        display: flex;
        align-items: center;
        justify-content: center;
      }
    </style>
  </head>
  <body>
    <script>
      window.atOptions = {
        key: ${safeKey},
        format: 'iframe',
        height: ${unit.height},
        width: ${unit.width},
        params: {}
      };
    </script>
    <script data-cfasync="false" src="${safeSrc}"></script>
  </body>
</html>`;
  }, [unit]);

  if (!unit || !srcDoc) return null;

  return (
    <div
      className={`overflow-hidden flex items-center justify-center ${className}`}
      style={{ maxWidth: '100%' }}
    >
      <iframe
        title={title}
        srcDoc={srcDoc}
        width={unit.width}
        height={unit.height}
        loading="lazy"
        referrerPolicy="no-referrer"
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
        className="border-0 block bg-transparent"
        style={{
          width: `${unit.width}px`,
          height: `${unit.height}px`,
          maxWidth: '100%',
        }}
      />
    </div>
  );
}
