/** Apply operator-supplied branding to a hosted page, leaving the default UI untouched. */
export function renderPublicationPage(html: string, publication?: { header: string; css: string }): string {
  if (!publication) return html;

  // Match both tags together so the wrapper is always balanced. Quoted attributes may contain ">".
  const body = /(<body(?=[\s>])(?:"[^"]*"|'[^']*'|[^"'>])*>)(.*)(<\/body\s*>)/is;
  return html
    .replace(body, (_, open, content, close) =>
      `${open}\n${publication.header}\n<main class="footnote-page">${content}</main>\n${close}`)
    .replace(/<\/head\s*>/i, tag => `<style>\n${publication.css}\n</style>\n${tag}`);
}
