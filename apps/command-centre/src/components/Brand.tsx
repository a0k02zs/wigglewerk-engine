import logoUrl from "../assets/wigglewerk-logo.png?inline";

/** The Wigglewerk primary logo, drawn in the current text colour (Ink on Paper, Paper on Ink). */
export function Wordmark({ className = "" }: { className?: string }) {
  return <span role="img" aria-label="Wigglewerk" className={`wordmark ${className}`} style={{ WebkitMaskImage: `url(${logoUrl})`, maskImage: `url(${logoUrl})` }} />;
}

