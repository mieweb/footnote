import { parse, type DefaultTreeAdapterTypes } from 'parse5';

function childElement(parent: DefaultTreeAdapterTypes.ParentNode, tagName: string) {
  return parent.childNodes.find((node): node is DefaultTreeAdapterTypes.Element =>
    'tagName' in node && node.tagName === tagName);
}

/** Apply operator-supplied branding to a hosted page, leaving the default UI untouched. */
export function renderPublicationPage(html: string, publication?: { header: string; css: string }): string {
  if (!publication) return html;

  // Locate the real tags, then splice the original source to preserve scripts and attributes verbatim.
  const root = childElement(parse(html, { sourceCodeLocationInfo: true }), 'html');
  if (!root) return html;
  const body = childElement(root, 'body')?.sourceCodeLocation;
  if (!body?.startTag || !body.endTag) return html;

  const cssAt = childElement(root, 'head')?.sourceCodeLocation?.endTag?.startOffset
    ?? body.startTag.startOffset;
  const start = body.startTag.endOffset;
  const end = body.endTag.startOffset;
  return html.slice(0, cssAt) + `<style>\n${publication.css}\n</style>\n` +
    html.slice(cssAt, start) + `\n${publication.header}\n<main class="footnote-page">` +
    html.slice(start, end) + '</main>\n' + html.slice(end);
}
