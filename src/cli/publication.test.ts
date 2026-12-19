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

test('does not insert an unmatched main tag when a body tag is omitted', () => {
  for (const html of ['Search</body>', '<body>Search']) {
    assert.equal(renderPublicationPage(html, publication), html);
  }
});
