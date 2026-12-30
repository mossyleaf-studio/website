<?php

declare(strict_types=1);

namespace App\Content\Application;

use App\Catalogue\Application\IntegrationToken;
use App\Catalogue\Domain\Product;
use App\Catalogue\Domain\ProductRepository;
use App\Contact\Application\StudioMailbox;
use App\Content\Domain\LegalKind;
use App\Content\Domain\LegalPage;
use App\Content\Domain\LegalPageRepository;
use App\Content\Domain\SiteTextRepository;
use App\Sales\Application\PaymentGateway;
use App\Sales\Application\ShippingZoneQueries;
use App\Sales\Domain\OrderRepository;
use App\Shared\Domain\Locale;

final readonly class ShopReadiness
{
    private const array LEGAL = ['terms' => LegalKind::Terms, 'legalNotice' => LegalKind::LegalNotice, 'privacy' => LegalKind::Privacy];

    public function __construct(
        private SiteTextRepository $texts,
        private PaymentGateway $gateway,
        private StudioMailbox $mailbox,
        private ShippingZoneQueries $zones,
        private ProductRepository $products,
        private LegalPageRepository $legalPages,
        private IntegrationToken $mossytrunk,
        private OrderRepository $orders,
    ) {
    }

    public function check(): ReadinessView
    {
        $onSale = $this->products->forSale(false);
        $written = [];
        foreach ($this->legalPages->all() as $page) {
            $written[$page->kind()->value] = self::hasText($page);
        }
        $legal = [];
        foreach (self::LEGAL as $key => $kind) {
            $legal[] = ReadinessItem::unless($key, !($written[$kind->value] ?? false), ReadinessState::Blocker);
        }
        $withoutPhoto = \count(array_filter($onSale, static fn (Product $product): bool => [] === $product->photos()));
        $testOrders = $this->orders->testOrdersHoldingUnits();

        return new ReadinessView([
            ReadinessItem::unless('identity', '' === trim($this->texts->current()->studioName()), ReadinessState::Blocker),
            ReadinessItem::unless('payment', !$this->gateway->isReady(false), ReadinessState::Blocker),
            ReadinessItem::unless('mail', !$this->mailbox->isOpen() || !$this->mailbox->hasTransport(), ReadinessState::Blocker),
            ReadinessItem::unless('shipping', [] === $this->zones->enabled(), ReadinessState::Blocker),
            ReadinessItem::unless('products', [] === $onSale, ReadinessState::Blocker, \count($onSale)),
            ...$legal,
            ReadinessItem::unless('photos', $withoutPhoto > 0, ReadinessState::Warning, $withoutPhoto),
            ReadinessItem::unless('mossytrunk', !$this->mossytrunk->isUsable(), ReadinessState::Warning),
            ReadinessItem::unless('testOrders', $testOrders > 0, ReadinessState::Warning, $testOrders),
        ]);
    }

    private static function hasText(LegalPage $page): bool
    {
        return '' !== trim($page->text()->in(Locale::En));
    }
}
