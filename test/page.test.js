const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { assert } = require('chai');

// Runs the page script against a minimal stand-in for jQuery, clicks the button and
// returns the options of the request it sent plus what it did to the result area.
function clickShorten() {
  const link = {
    faded: 0,
    html(value) {
      this.shownHtml = value;
      return this;
    },
    text(value) {
      this.shownText = value;
      return this;
    },
    hide() {
      return this;
    },
    fadeIn() {
      this.faded += 1;
      return this;
    },
  };
  let onClick;
  let request;
  const elements = {
    '.btn-shorten': { on: (event, handler) => { onClick = handler; } },
    '#url-field': { val: () => 'https://example.com/a/long/path' },
    '#link': link,
  };
  const $ = (selector) => elements[selector];
  $.ajax = (options) => { request = options; };

  const script = fs.readFileSync(path.join(__dirname, '..', 'view', 'javascript', 'shorten.js'), 'utf8');
  vm.runInNewContext(script, { $ });
  onClick();

  return { request, link };
}

describe('page script', () => {
  it('shows the short link when the API answers', () => {
    const { request, link } = clickShorten();

    request.success({ shortUrl: 'https://short.example/dPas' });

    assert.include(link.shownHtml, 'href="https://short.example/dPas"');
    assert.equal(link.faded, 1);
  });

  it('shows the error message of the API when shortening fails', () => {
    const { request, link } = clickShorten();

    request.error({ responseJSON: { error: 'URL must be a valid http or https URL' } });

    assert.equal(link.shownText, 'URL must be a valid http or https URL');
    assert.equal(link.faded, 1);
  });

  it('shows a generic message when the answer has no error message', () => {
    const { request, link } = clickShorten();

    request.error({ status: 0 });

    assert.equal(link.shownText, 'Something went wrong, try again');
    assert.equal(link.faded, 1);
  });

  it('writes the error as text, not as HTML', () => {
    const { request, link } = clickShorten();

    request.error({ responseJSON: { error: '<img src=x onerror=alert(1)>' } });

    assert.equal(link.shownText, '<img src=x onerror=alert(1)>');
    assert.isUndefined(link.shownHtml);
  });
});
