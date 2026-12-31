import unittest
from unittest.mock import Mock, patch

from arxiv_assistant.apis.arxiv import get_papers_from_arxiv_api, get_papers_from_arxiv_rss
from arxiv_assistant.utils.utils import Paper

RSS = """<rss version="2.0" xmlns:arxiv="http://arxiv.org/schemas/atom" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel><item>
<title>A dwarf galaxy</title><link>https://arxiv.org/abs/2603.00243</link>
<description>arXiv:2603.00243v1 Announce Type: new Abstract: Stars.</description>
<category>astro-ph.GA</category><category>astro-ph.SR</category>
<arxiv:announce_type>new</arxiv:announce_type><dc:creator>Abigail J. Lee</dc:creator>
</item></channel></rss>"""
API = """<feed xmlns="http://www.w3.org/2005/Atom" xmlns:arxiv="http://arxiv.org/schemas/atom"><entry>
<id>http://arxiv.org/abs/2603.00243v1</id><title>A dwarf galaxy</title><summary>Stars.</summary>
<author><name>Abigail J. Lee</name></author><arxiv:primary_category term="astro-ph.GA"/>
</entry></feed>"""


class PrimaryCategoryTests(unittest.TestCase):
    @patch("arxiv_assistant.apis.arxiv.requests.get")
    def test_both_sources_record_the_primary_category(self, get):
        get.return_value = Mock(text=RSS)
        _, rss_papers = get_papers_from_arxiv_rss("astro-ph.SR")
        get.return_value = Mock(text=API)
        _, api_papers = get_papers_from_arxiv_api("astro-ph.SR", (2026, 3, 1), (2026, 3, 1))
        self.assertEqual([paper.primary_category for paper in rss_papers + api_papers], ["astro-ph.GA", "astro-ph.GA"])

    def test_primary_category_does_not_affect_deduplication(self):
        papers = {Paper(["Ada"], "Title", "Abstract", "2603.00243", category) for category in ("astro-ph.GA", "")}
        self.assertEqual(len(papers), 1)


if __name__ == "__main__":
    unittest.main()
