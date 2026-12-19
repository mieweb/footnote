import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderPublicationPage } from './publication.js';

const publication = { header: '<nav>Home</nav>', css: 'nav { color: blue; }' };

test('leaves the default UI unchanged when branding is disabled', () => {
  const html = '<html><head></head><body>Search</body></html>';
  assert.equal(renderPublicationPage(html), html);
});

test('brands pages with plain, attributed and uppercase body tags without changing the tags', () => {
  for (const [headEnd, body, bodyEnd] of [
    ['</head>', '<body>', '</body>'],
    ['</head>', '<body class="publication">', '</body>'],
    ['</HEAD>', '<BODY\n  data-title="A > B" class="publication">', '</BODY>'],
  ]) {
    const html = `<html><head>${headEnd}${body}Search${bodyEnd}</html>`;
    assert.equal(renderPublicationPage(html, publication),
      `<html><head><style>\n${publication.css}\n</style>\n${headEnd}${body}\n` +
      `${publication.header}\n<main class="footnote-page">Search</main>\n${bodyEnd}</html>`);
  }
});

test('leaves fragments without an explicit body start tag unchanged', () => {
  assert.equal(renderPublicationPage('Search</body>', publication), 'Search</body>');
});

test('closes the wrapper before the document ends when the body end tag is omitted', () => {
  for (const suffix of ['', '</HTML>']) {
    const html = '<html><head></head><body>Search' + suffix;
    const result = renderPublicationPage(html, publication);
    assert.ok(result.endsWith(publication.header + '\n<main class="footnote-page">Search</main>\n' + suffix));
  }
});

test('ignores tag-shaped text in scripts, styles and comments', () => {
  const prefix = '<!doctype html><!-- <body>preview</body> --><html><head>' +
    '<script>const template = "<body>Preview</body></head>";</script>' +
    '<style>p::after { content: "</head><body>"; }</style>';
  const content = '<script>const close = "</body>";</script>Search';
  const suffix = '</body><!-- </body> --></html>';
  const html = prefix + '</head><body>' + content + suffix;
  assert.equal(renderPublicationPage(html, publication),
    prefix + '<style>\n' + publication.css + '\n</style>\n</head><body>\n' +
    publication.header + '\n<main class="footnote-page">' + content + '</main>\n' + suffix);
});

test('uses a neutral wrapper when the author already supplied a main landmark', () => {
  for (const landmark of ['<MAIN id="content">Search</MAIN>', '<section role="main">Search</section>']) {
    const content = '<div>' + landmark + '</div>';
    const html = '<html><head></head><body>' + content + '</body></html>';
    const result = renderPublicationPage(html, publication);
    assert.ok(result.includes(publication.header + '\n<div class="footnote-page">' + content + '</div>'));
    assert.doesNotMatch(result, /<main class="footnote-page">/i);
  }
});

test('includes the body itself when checking for a main landmark', () => {
  const html = '<html><head></head><body role="main">Search</body></html>';
  const result = renderPublicationPage(html, publication);
  assert.ok(result.includes('<body role="main">\n' + publication.header +
    '\n<div class="footnote-page">Search</div>\n</body>'));
});

test('uses the first recognized, non-abstract role in an ordered fallback list', () => {
  for (const [role, wrapper] of [
    ['main region', 'div'],
    ['region main', 'main'],
    ['unknown landmark\tMAIN region', 'div'],
    ['unknown navigation main', 'main'],
    ['domain', 'main'],
  ]) {
    const content = `<section role="${role}">Search</section>`;
    const html = `<html><head></head><body>${content}</body></html>`;
    assert.ok(renderPublicationPage(html, publication).includes(
      `<${wrapper} class="footnote-page">${content}</${wrapper}>`), role);
  }
});
