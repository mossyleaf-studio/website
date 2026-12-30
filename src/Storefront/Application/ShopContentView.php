<?php

declare(strict_types=1);

namespace App\Storefront\Application;

use App\Content\Application\ImageView;
use App\Content\Application\TypefaceView;
use App\Content\Domain\Artwork;
use App\Content\Domain\FontRole;
use App\Content\Domain\LegalPage;
use App\Content\Domain\Link;
use App\Content\Domain\SiteText;
use App\Shared\Application\LocalizedText;

final readonly class ShopContentView
{
    /**
     * @param list<ShopLinkView>      $links
     * @param list<ShopArtworkView>   $artworks
     * @param list<ShopLegalPageView> $legal
     */
    public function __construct(
        public string $studioName = '',
        public LocalizedText $intro = new LocalizedText(),
        public LocalizedText $metaDescription = new LocalizedText(),
        public LocalizedText $pageTitle = new LocalizedText(),
        public LocalizedText $aboutTitle = new LocalizedText(),
        public LocalizedText $aboutText = new LocalizedText(),
        public LocalizedText $galleryTitle = new LocalizedText(),
        public LocalizedText $announcement = new LocalizedText(),
        public LocalizedText $priceNote = new LocalizedText(),
        public array $links = [],
        public array $artworks = [],
        public ?ImageView $logo = null,
        public ?TypefaceView $headingFont = null,
        public ?TypefaceView $bodyFont = null,
        public array $legal = [],
    ) {
    }

    /**
     * @param list<Link>      $links
     * @param list<Artwork>   $artworks
     * @param list<LegalPage> $legal
     */
    public static function of(SiteText $text, array $links, array $artworks, array $legal = []): self
    {
        return new self(
            $text->studioName(),
            LocalizedText::of($text->intro(), $text->introFr()),
            LocalizedText::of($text->metaDescription(), $text->metaDescriptionFr()),
            LocalizedText::of($text->pageTitle(), $text->searchTitleFr()),
            LocalizedText::of($text->aboutTitle(), $text->aboutTitleFr()),
            LocalizedText::of($text->aboutText(), $text->aboutTextFr()),
            LocalizedText::of($text->galleryTitle(), $text->galleryTitleFr()),
            LocalizedText::of($text->announcement(), $text->announcementFr()),
            LocalizedText::of($text->priceNote(), $text->priceNoteFr()),
            array_map(ShopLinkView::of(...), $links),
            array_map(ShopArtworkView::of(...), $artworks),
            ImageView::ofLogo($text->logo()),
            TypefaceView::of($text->font(FontRole::Heading)),
            TypefaceView::of($text->font(FontRole::Body)),
            array_map(ShopLegalPageView::of(...), $legal),
        );
    }
}
