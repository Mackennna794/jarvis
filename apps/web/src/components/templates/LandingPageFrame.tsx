import { useEffect, useState, type CSSProperties } from 'react';

export type LandingPageFrameProps = {
  className?: string;
  sourceUrl: string;
  style?: CSSProperties;
  title: string;
};

// Exact sandbox flags from ThreeUI LandingPageFrame.tsx (SHA-256 61de2cc5...)
const URL_FRAME_SANDBOX =
  'allow-downloads allow-forms allow-modals allow-popups allow-same-origin allow-scripts';

export function LandingPageFrame({ className, sourceUrl, style, title }: LandingPageFrameProps) {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(false);
  }, [sourceUrl]);

  return (
    <div
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: '#000',
        ...style
      }}
    >
      {!loaded && (
        <div
          aria-live="polite"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#94C5DB',
            fontSize: '12px',
            letterSpacing: '0.12em',
            textTransform: 'uppercase'
          }}
        >
          Loading Sublevel Studio...
        </div>
      )}
      <iframe
        title={title}
        src={sourceUrl}
        sandbox={URL_FRAME_SANDBOX}
        onLoad={() => setLoaded(true)}
        style={{
          width: '100%',
          height: '100%',
          border: '0',
          display: 'block',
          opacity: loaded ? 1 : 0,
          transition: 'opacity 250ms ease'
        }}
      />
    </div>
  );
}
