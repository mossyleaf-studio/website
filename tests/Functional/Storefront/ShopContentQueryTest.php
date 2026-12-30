<?php

declare(strict_types=1);

namespace App\Tests\Functional\Storefront;

use App\Storefront\Application\SiteSnapshots;
use App\Storefront\Application\StorefrontQueries;
use App\Storefront\Domain\PublicPage;
use App\Storefront\Domain\PublishedSite;
use App\Storefront\Domain\PublishedSiteRepository;
use App\Tests\Support\Json;
use App\Tests\Support\SignsInClient;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

final class ShopContentQueryTest extends WebTestCase
{
    use SignsInClient;

    public function testTheDraftIsReadLiveAndThePublicReadsTheFrozenTexts(): void
    {
        $client = self::signedInClient();
        $client->disableReboot();
        $queries = self::getContainer()->get(StorefrontQueries::class);

        self::assertSame('', $queries->shop(false)->studioName);

        $client->jsonRequest('PUT', '/api/admin/texts/about', ['title' => 'About', 'text' => 'Published.', 'titleFr' => 'À propos', 'textFr' => 'Publié.']);
        $client->jsonRequest('POST', '/api/admin/publication', ['page' => 'note']);
        $client->jsonRequest('PUT', '/api/admin/texts/about', ['title' => 'About', 'text' => 'Draft.', 'titleFr' => 'À propos', 'textFr' => 'Brouillon.']);

        self::assertSame(['Published.', 'Publié.'], [$queries->shop(false)->aboutText->en, $queries->shop(false)->aboutText->fr]);
        self::assertSame(['Draft.', 'Brouillon.'], [$queries->shop(true)->aboutText->en, $queries->shop(true)->aboutText->fr]);
    }

    public function testARowPublishedBeforeTheShopGotItsOwnContextReadsTheSame(): void
    {
        $client = self::createClient();
        $client->disableReboot();
        $note = <<<'JSON'
            {"studioName":"Moss \u0026 Co","intro":"Little critters.","metaDescription":"Drawings.","pageTitle":"Moss","logo":{"url":"/media/artworks/logo.webp","width":800,"height":600},"homeNote":{"title":"Growing","text":"Soon."},"about":{"title":"About","paragraphs":["Hello."]},"featured":{"id":"01J00000000000000000000001","url":"/media/artworks/fern.webp","alt":"A fern","width":1600,"height":1200,"featured":true},"gallery":{"title":"Gallery","artworks":[{"id":"01J00000000000000000000002","url":"/media/artworks/moth.webp","alt":"A moth","width":900,"height":900,"featured":false}]},"links":[{"id":"01J00000000000000000000003","title":"Etsy","description":"Prints","url":"https://www.etsy.com/shop/mossyleafstudio","tape":"blossom"}],"fonts":{"heading":{"family":"Caveat","weight":700,"stylesheet":"/fonts/caveat.css"},"body":null},"retired":"field"}
            JSON;
        $shop = <<<'JSON'
            {"studioName":"Moss \u0026 Co","intro":{"en":"Little critters.","fr":"Petites bêtes."},"metaDescription":{"en":"Drawings.","fr":"Dessins."},"pageTitle":{"en":"Moss","fr":"Mousse"},"aboutTitle":{"en":"About","fr":"À propos"},"aboutText":{"en":"Hello.","fr":"Bonjour."},"galleryTitle":{"en":"Gallery","fr":"Galerie"},"announcement":{"en":"","fr":""},"priceNote":{"en":"No VAT","fr":"TVA non applicable"},"links":[{"id":"01J00000000000000000000003","title":{"en":"Etsy","fr":"Boutique Etsy"},"description":{"en":"Prints","fr":"Tirages"},"url":"https://www.etsy.com/shop/mossyleafstudio","tape":"blossom"}],"artworks":[{"id":"01J00000000000000000000001","url":"/media/artworks/fern.webp","alt":{"en":"A fern","fr":"Une fougère"},"width":1600,"height":1200,"featured":true},{"id":"01J00000000000000000000002","url":"/media/artworks/moth.webp","alt":{"en":"A moth","fr":"Un papillon"},"width":900,"height":900,"featured":false}],"logo":{"url":"/media/artworks/logo.webp","width":800,"height":600},"headingFont":{"family":"Caveat","weight":700,"stylesheet":"/fonts/caveat.css"},"bodyFont":null,"legal":[{"kind":"terms","text":{"en":"Pay first.","fr":"Payez d\u0027abord."},"updatedAt":"2026-12-01"}]}
            JSON;
        self::getContainer()->get(PublishedSiteRepository::class)->add(PublishedSite::first($note, $shop, [], PublicPage::Note, 'Louis', new \DateTimeImmutable()));
        self::getContainer()->get(EntityManagerInterface::class)->flush();

        $queries = self::getContainer()->get(StorefrontQueries::class);
        $read = $queries->shop(false);
        $shown = Json::decode($client->request('GET', '/')->filter('#site-content')->text());
        $expected = Json::decode($note);
        $expected['homeNote'] = ['title' => 'Growing', 'blocks' => Json::array($shown, 'homeNote', 'blocks')];

        self::assertJsonStringEqualsJsonString($shop, self::getContainer()->get(SiteSnapshots::class)->encodeShop($read));
        self::assertSame($expected, $shown);
        self::assertSame('logo.webp', $queries->publicLogoFile());
    }
}
