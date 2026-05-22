const { extractLinks } = require('./index.js');
const assert = require('assert');

const md = `# Test
[Google](https://google.com) and [internal](#section) and [npm](https://npmjs.com)`;
const links = extractLinks(md);
assert.deepStrictEqual(links, ['https://google.com', 'https://npmjs.com']);
console.log('All tests passed ✓');
