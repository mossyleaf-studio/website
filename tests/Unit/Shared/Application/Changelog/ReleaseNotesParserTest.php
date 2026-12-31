<?php

declare(strict_types=1);

namespace App\Tests\Unit\Shared\Application\Changelog;

use App\Shared\Application\Changelog\NoteItem;
use App\Shared\Application\Changelog\NoteSection;
use App\Shared\Application\Changelog\ReleaseNotesParser;
use PHPUnit\Framework\TestCase;

final class ReleaseNotesParserTest extends TestCase
{
    public function testSectionsHoldItemsWithTheirScopeAndPullRequest(): void
    {
        $sections = new ReleaseNotesParser()->parse("### Features\n\n- **orders:** Ship the check (#12)\n  - Plain subject  \n   \n### Bug Fixes\n\n- **stock:** Round (#13) (**BREAKING**)\n- Drop it (**BREAKING**)\n");

        self::assertEquals([
            new NoteSection('Features', [new NoteItem('orders', 'Ship the check', 12), new NoteItem(null, 'Plain subject', null)]),
            new NoteSection('Bug Fixes', [new NoteItem('stock', 'Round (BREAKING)', 13), new NoteItem(null, 'Drop it (BREAKING)', null)]),
        ], $sections);
    }

    public function testUnknownLinesStayAsTypedEvenBeforeAnyHeading(): void
    {
        $sections = new ReleaseNotesParser()->parse("Intro <script>x</script> [a](http://x)\n### Features\n- **a:** <b>bold</b> (#1)");

        self::assertEquals([
            new NoteSection('', [new NoteItem(null, 'Intro <script>x</script> [a](http://x)', null)]),
            new NoteSection('Features', [new NoteItem('a', '<b>bold</b>', 1)]),
        ], $sections);
    }

    public function testMultibyteCharactersDoNotSplitALine(): void
    {
        $sections = new ReleaseNotesParser()->parse('- add a ✅ mark to Å (#12)');

        self::assertEquals([new NoteSection('', [new NoteItem(null, 'add a ✅ mark to Å', 12)])], $sections);
    }

    public function testEmptyNotesHaveNoSection(): void
    {
        self::assertSame([], new ReleaseNotesParser()->parse("\n\n### Features\n\n"));
    }
}
