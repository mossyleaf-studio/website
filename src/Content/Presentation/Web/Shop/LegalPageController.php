<?php

declare(strict_types=1);

namespace App\Content\Presentation\Web\Shop;

use App\Content\Domain\LegalKind;
use App\Shared\Application\Markdown;
use App\Storefront\Application\ShopLegalPageView;
use App\Storefront\Application\StorefrontQueries;
use App\Storefront\Presentation\Web\Shop\ShopDoor;
use App\Storefront\Presentation\Web\Shop\ShopPage;
use App\Storefront\Presentation\Web\Shop\ShopUrls;
use App\Storefront\Presentation\Web\Shop\SiteLabels;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Requirement\EnumRequirement;

#[AsController]
#[Route('/{_locale}/legal/{kind}', name: 'shop_legal', requirements: ['_locale' => 'en|fr', 'kind' => new EnumRequirement(LegalKind::class)], methods: ['GET'], stateless: true)]
final readonly class LegalPageController
{
    public function __construct(
        private ShopDoor $door,
        private ShopUrls $urls,
        private StorefrontQueries $queries,
        private ShopPage $page,
        private SiteLabels $labels,
        private Markdown $markdown,
    ) {
    }

    public function __invoke(Request $request, LegalKind $kind, bool $preview = false): Response
    {
        if (!$this->door->admits($preview)) {
            return new RedirectResponse($this->urls->closed());
        }

        $locale = ShopUrls::locale($request);
        $content = $this->queries->shop($preview);
        $page = array_find($content->legal, static fn (ShopLegalPageView $candidate): bool => $candidate->kind === $kind->value);
        $text = $page?->text->in($locale) ?? '';
        if ('' === $text) {
            throw new NotFoundHttpException();
        }
        $title = $this->labels->label($locale->value, 'legal.title.'.$kind->value);

        return $this->page->render($request, $preview, $content, [
            'page' => 'legal',
            'kind' => $kind->value,
            'title' => $title,
            'text' => $this->markdown->parse($text),
            'updatedAt' => $page->updatedAt,
        ], $title);
    }
}
