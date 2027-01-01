import assert from "node:assert/strict";
import { addToJabref } from "../site/app.js";
import { balanceBraces, bibtexAuthors, hasModernArxivId, toBibtex } from "../site/bibtex.js";

const paper = {
  arxiv_id: "2603.00243",
  title: "The Star Formation History of WLM",
  authors: ["Abigail J. Lee", "Daniel R. Weisz"],
  abstract: String.raw`Bright ($M_{J}<-4.9$ mag) stars formed 50% of the mass.`,
  primary_category: "astro-ph.GA",
};
assert.equal(toBibtex(paper), String.raw`@Article{,
  author = {Lee, Abigail J. and Weisz, Daniel R.},
  journal = {ArXiv e-prints},
  title = {The Star Formation History of WLM},
  year = {2026},
  month = mar,
  abstract = {Bright ($M_{J}<-4.9$ mag) stars formed 50% of the mass.},
  archiveprefix = {arXiv},
  doi = {10.48550/arXiv.2603.00243},
  eprint = {2603.00243},
  groups = {Preprint},
  file = {:https\://arxiv.org/pdf/2603.00243:PDF},
  primaryclass = {astro-ph.GA},
  publisher = {arXiv},
}
`);
assert.doesNotMatch(toBibtex({ ...paper, primary_category: undefined }), /primaryclass/);

assert.equal(balanceBraces("a {b} c"), "a {b} c");
assert.equal(balanceBraces("a {b c"), "a b c");
assert.equal(balanceBraces("a b} {c}"), "a b {c}");
assert.equal(balanceBraces(String.raw`$\{x\}$ {\alpha}`), String.raw`$\{x\}$ {\alpha}`);
assert.equal(balanceBraces(String.raw`$\left\{x_{1} \right.$`), String.raw`$\left\lbrace x_{1} \right.$`);
assert.equal(balanceBraces(String.raw`\{a} b`), String.raw`\lbrace a b`);

assert.equal(bibtexAuthors(["Arjen van der Wel", "E. M. de Gouveia Dal Pino"]), "van der Wel, Arjen and de Gouveia Dal Pino, E. M.");
assert.equal(bibtexAuthors(["Laerte Sodré Jr.", "Rodolfo Montez", "Jr."]), "Sodré, Jr., Laerte and Montez, Jr., Rodolfo");
assert.equal(bibtexAuthors(["The LIGO Scientific Collaboration", ":", "Zamri", "Sownak Bose (Durham)"]), "{The LIGO Scientific Collaboration} and Zamri and Bose, Sownak");

assert.equal(hasModernArxivId(paper), true);
assert.equal(hasModernArxivId({ arxiv_id: "0603163" }), false);

// Stand in for JabRef: queries return a match once the paper has been imported.
function mockJabref({ imported = false, importsEntries = true } = {}) {
  const posts = [];
  globalThis.fetch = async (url, options) => {
    if (url.endsWith("/libraries:query")) {
      assert.deepEqual(JSON.parse(options.body), { queries: ["eprint=2603.00243"] });
      return { ok: true, json: async () => ({ results: [{ matches: imported ? [{ entryId: "Lee2026" }] : [] }] }) };
    }
    posts.push({ url, body: options.body });
    imported = importsEntries;
    return { ok: true };
  };
  return posts;
}
let posts = mockJabref();
assert.equal(await addToJabref(paper, 0), "Added: Lee2026");
assert.deepEqual(posts, [{ url: "http://localhost:23119/libraries/current/entries?group=Preprint", body: toBibtex(paper) }]);
posts = mockJabref({ imported: true });
assert.equal(await addToJabref(paper, 0), "In library: Lee2026");
assert.equal(posts.length, 0);
mockJabref({ importsEntries: false });
assert.equal(await addToJabref(paper, 0), "Sent; check JabRef");
globalThis.fetch = async () => ({ ok: false, status: 500 });
await assert.rejects(addToJabref(paper, 0), /JabRef returned 500/);
console.log("BibTeX export and JabRef import: ok");
