import { parse, type DefaultTreeAdapterTypes } from 'parse5';

function childElement(parent: DefaultTreeAdapterTypes.ParentNode, tagName: string) {
  return parent.childNodes.find((node): node is DefaultTreeAdapterTypes.Element =>
    'tagName' in node && node.tagName === tagName);
}

function hasMainLandmark(body: DefaultTreeAdapterTypes.Element): boolean {
  const nodes = [...body.childNodes];
  while (nodes.length) {
    const node = nodes.pop()!;
    if (!('tagName' in node)) continue;
    if (node.tagName === 'main' || node.attrs.some(attr =>
      attr.name === 'role' && attr.value.trim().toLowerCase() === 'main')) return true;
    for (const child of node.childNodes) nodes.push(child);
  }
  return false;
}

/** Apply operator-supplied branding to a hosted page, leaving the default UI untouched. */
export function renderPublicationPage(html: string, publication?: { header: string; css: string }): string {
  if (!publication) return html;

  // Locate the real tags, then splice the original source to preserve scripts and attributes verbatim.
  const root = childElement(parse(html, { sourceCodeLocationInfo: true }), 'html');
  if (!root) return html;
  const bodyElement = childElement(root, 'body');
  const body = bodyElement?.sourceCodeLocation;
  if (!bodyElement || !body?.startTag || !body.endTag) return html;
  const wrapper = hasMainLandmark(bodyElement) ? 'div' : 'main';

  const cssAt = childElement(root, 'head')?.sourceCodeLocation?.endTag?.startOffset
    ?? body.startTag.startOffset;
  const start = body.startTag.endOffset;
  const end = body.endTag.startOffset;
  return html.slice(0, cssAt) + `<style>\n${publication.css}\n</style>\n` +
    html.slice(cssAt, start) + `\n${publication.header}\n<${wrapper} class="footnote-page">` +
    html.slice(start, end) + `</${wrapper}>\n` + html.slice(end);
}
