const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
export const JABREF_GROUP = "Preprint";
const GROUP_AUTHOR = /\b(collaborations?|consortium|team|survey|group)\b/i;
const NAME_SUFFIX = /^(jr\.?|sr\.?|ii|iii|iv)$/i;

export const hasModernArxivId = paper => /^\d{4}\.\d{4,5}$/.test(paper.arxiv_id);

// An unmatched brace breaks the BibTeX entry, so drop it. JabRef ignores escaped braces but BibTeX
// counts them, so escaped ones are paired separately and an unmatched \{ becomes \lbrace.
export function balanceBraces(text) {
  const characters = [...text];
  const open = { plain: [], escaped: [] };
  const replaceUnmatched = (index, kind) => {
    characters[index] = kind === "plain" ? "" : characters[index] === "{" ? "lbrace " : "rbrace ";
  };
  characters.forEach((character, index) => {
    const kind = characters[index - 1] === "\\" ? "escaped" : "plain";
    if (character === "{") open[kind].push(index);
    else if (character === "}" && open[kind].pop() === undefined) replaceUnmatched(index, kind);
  });
  for (const kind of ["plain", "escaped"]) open[kind].forEach(index => replaceUnmatched(index, kind));
  return characters.join("");
}

const cleanField = text => balanceBraces(String(text || "").replace(/\s+/g, " ").trim());

function bibtexName(name) {
  if (GROUP_AUTHOR.test(name) || /,| and /.test(name)) return `{${name}}`;
  const words = name.split(" ");
  const suffix = words.length > 2 && NAME_SUFFIX.test(words.at(-1)) ? words.pop() : "";
  // As in BibTeX, a lowercase particle ("de", "van der") starts the family name.
  const particle = words.findIndex((word, index) => index > 0 && /^\p{Ll}/u.test(word));
  const familyStart = particle > 0 ? particle : words.length - 1;
  const given = words.slice(0, familyStart).join(" ");
  return [words.slice(familyStart).join(" "), suffix, given].filter(Boolean).join(", ");
}

export function bibtexAuthors(authors) {
  const names = [];
  for (const author of authors) {
    const name = cleanField(author.replace(/\s*\([^()]*\)\s*$/, ""));
    // "Name, Jr." reaches the archive as two authors.
    if (NAME_SUFFIX.test(name) && names.length) names[names.length - 1] += ` ${name}`;
    else if (/\p{L}/u.test(name)) names.push(name);
  }
  return names.map(bibtexName).join(" and ");
}

export function toBibtex(paper) {
  const arxivId = paper.arxiv_id;
  const fields = {
    author: bibtexAuthors(paper.authors),
    journal: "ArXiv e-prints",
    title: cleanField(paper.title),
    year: `20${arxivId.slice(0, 2)}`,
    month: MONTHS[Number(arxivId.slice(2, 4)) - 1],
    abstract: cleanField(paper.abstract),
    archiveprefix: "arXiv",
    doi: `10.48550/arXiv.${arxivId}`,
    eprint: arxivId,
    // JabRef 6.0 loses the group picked in its import dialog, so the entry names it too.
    groups: JABREF_GROUP,
    file: `:https\\://arxiv.org/pdf/${arxivId}:PDF`,
    primaryclass: paper.primary_category,
    publisher: "arXiv",
  };
  const lines = Object.entries(fields).filter(([, value]) => value)
    .map(([name, value]) => `  ${name} = ${name === "month" ? value : `{${value}}`},`);
  return `@Article{,\n${lines.join("\n")}\n}\n`;
}
