<?php

declare(strict_types=1);

namespace App\Tests\Functional\Content\Api;

use App\Tests\Support\Json;
use App\Tests\Support\SignsInClient;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

final class LinksApiTest extends WebTestCase
{
    use SignsInClient;

    public function testALinkIsCreatedAtTheEndEditedAndDeleted(): void
    {
        $client = self::signedInClient();

        $client->jsonRequest('POST', '/api/admin/links', ['title' => 'Ko-fi', 'description' => 'Buy a coffee', 'url' => 'https://ko-fi.com/mossyleaf', 'tape' => 'blossom']);
        self::assertResponseStatusCodeSame(201);
        $id = Json::string(Json::decode((string) $client->getResponse()->getContent()), 'id');
        self::assertSame('Ko-fi', Json::string(self::links($client), 2, 'title'));

        $client->jsonRequest('PUT', '/api/admin/links/'.$id, ['title' => 'Ko-fi page', 'description' => 'Buy a coffee', 'url' => 'https://ko-fi.com/mossyleaf', 'tape' => 'leaf']);
        self::assertResponseIsSuccessful();
        self::assertSame('leaf', Json::string(Json::decode((string) $client->getResponse()->getContent()), 'tape'));

        $client->jsonRequest('DELETE', '/api/admin/links/'.$id);
        self::assertResponseStatusCodeSame(204);
        self::assertCount(2, self::links($client));
    }

    public function testALinkCarriesItsFrenchTextsWhichAnEditWithoutThemLeavesAlone(): void
    {
        $client = self::signedInClient();
        self::assertSame(['', ''], array_column(self::links($client), 'titleFr'));

        $client->jsonRequest('POST', '/api/admin/links', ['title' => 'Ko-fi', 'description' => 'Buy a coffee', 'url' => 'https://ko-fi.com/mossyleaf', 'tape' => 'leaf', 'titleFr' => ' Ko-fi en français ', 'descriptionFr' => 'Offrir un café']);
        self::assertResponseStatusCodeSame(201);
        $link = Json::decode((string) $client->getResponse()->getContent());
        self::assertSame(['Ko-fi en français', 'Offrir un café'], [Json::string($link, 'titleFr'), Json::string($link, 'descriptionFr')]);

        $client->jsonRequest('PUT', '/api/admin/links/'.Json::string($link, 'id'), ['title' => 'Ko-fi page', 'description' => 'Buy a coffee', 'url' => 'https://ko-fi.com/mossyleaf', 'tape' => 'leaf']);
        self::assertResponseIsSuccessful();
        self::assertSame(['Ko-fi page', 'Ko-fi en français', 'Offrir un café'], [Json::string(self::links($client), 2, 'title'), Json::string(self::links($client), 2, 'titleFr'), Json::string(self::links($client), 2, 'descriptionFr')]);

        $client->jsonRequest('PUT', '/api/admin/links/'.Json::string($link, 'id'), ['title' => 'Ko-fi page', 'description' => 'Buy a coffee', 'url' => 'https://ko-fi.com/mossyleaf', 'tape' => 'leaf', 'titleFr' => '', 'descriptionFr' => str_repeat('é', 121)]);
        self::assertResponseStatusCodeSame(422);
        self::assertSame(['descriptionFr'], array_column(Json::array(Json::decode((string) $client->getResponse()->getContent()), 'violations'), 'propertyPath'));
    }

    public function testATextPastedWithANulCharacterIsKeptWhole(): void
    {
        $client = self::signedInClient();

        $client->jsonRequest('POST', '/api/admin/links', ['title' => "Ko-fi\0 page", 'description' => 'Type \u0000 here', 'url' => 'https://ko-fi.com/mossyleaf']);

        self::assertResponseStatusCodeSame(201);
        self::getContainer()->get(EntityManagerInterface::class)->clear();
        self::assertSame(['Ko-fi page', 'Type \u0000 here'], [Json::string(self::links($client), 2, 'title'), Json::string(self::links($client), 2, 'description')]);
    }

    public function testLinksAreReordered(): void
    {
        $client = self::signedInClient();
        $ids = array_column(self::links($client), 'id');

        $client->jsonRequest('PUT', '/api/admin/links/order', ['ids' => array_reverse($ids)]);

        self::assertResponseIsSuccessful();
        self::assertSame(['Follow on Instagram', 'Shop on Etsy'], array_column(self::links($client), 'title'));
    }

    /**
     * @return list<array<string, string>>
     */
    private static function links(KernelBrowser $client): array
    {
        $client->jsonRequest('GET', '/api/admin/links');
        self::assertResponseIsSuccessful();

        /** @var list<array<string, string>> $links */
        $links = Json::decode((string) $client->getResponse()->getContent());

        return $links;
    }
}
