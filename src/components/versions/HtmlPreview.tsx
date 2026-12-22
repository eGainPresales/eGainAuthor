/**
 * Read-only article HTML in a sandboxed iframe (no scripts, isolated styles),
 * so stored content can't run code or restyle the app.
 */
export function HtmlPreview({ html, title, className }: { html?: string; title: string; className?: string }) {
  const doc = `<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><style>
    body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;font-size:14px;line-height:1.5;color:#1f2430;margin:12px 14px;word-wrap:break-word}
    img{max-width:100%;height:auto} table{border-collapse:collapse;max-width:100%} td,th{border:1px solid #d8dce3;padding:4px 6px}
    pre{white-space:pre-wrap}
  </style></head><body>${html || '<p style="color:#8a90a0">This version has no content.</p>'}</body></html>`
  return <iframe className={className} title={title} sandbox="allow-popups" srcDoc={doc} />
}
