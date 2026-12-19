import { roles } from 'aria-query';
import { parse, type DefaultTreeAdapterTypes } from 'parse5';

function childElement(parent: DefaultTreeAdapterTypes.ParentNode, tagName: string) {
  return parent.childNodes.find((node): node is DefaultTreeAdapterTypes.Element =>
    'tagName' in node && node.tagName === tagName);
}

// WAI-ARIA 1.2 §4.1 uses the first recognized non-abstract role in source order.
const concreteRoles = new Set<string>(
  roles.entries().filter(([, definition]) => !definition.abstract).map(([name]) => name)
);

function hasMainLandmark(body: DefaultTreeAdapterTypes.Element): boolean {
  const nodes: DefaultTreeAdapterTypes.ChildNode[] = [body];
  while (nodes.length) {
    const node = nodes.pop()!;
    if (!('tagName' in node)) continue;
    const role = node.attrs.find(attr => attr.name === 'role')?.value
      .toLowerCase().split(/\s+/).find(token => concreteRoles.has(token));
    if (node.tagName === 'main' || role === 'main') return true;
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
  if (!bodyElement || !body?.startTag) return html;
  const wrapper = hasMainLandmark(bodyElement) ? 'div' : 'main';

  const cssAt = childElement(root, 'head')?.sourceCodeLocation?.endTag?.startOffset
    ?? body.startTag.startOffset;
  const start = body.startTag.endOffset;
  // HTML allows the body and html closing tags to be omitted independently.
  const end = body.endTag?.startOffset ?? root.sourceCodeLocation?.endTag?.startOffset ?? html.length;
  return html.slice(0, cssAt) + `<style>\n${publication.css}\n</style>\n` +
    html.slice(cssAt, start) + `\n${publication.header}\n<${wrapper} class="footnote-page">` +
    html.slice(start, end) + `</${wrapper}>\n` + html.slice(end);
}
