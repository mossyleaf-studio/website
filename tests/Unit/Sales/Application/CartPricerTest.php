<?php

declare(strict_types=1);

namespace App\Tests\Unit\Sales\Application;

use App\Catalogue\Application\CatalogueQueries;
use App\Catalogue\Application\HeldUnits;
use App\Catalogue\Domain\CategoryRepository;
use App\Catalogue\Domain\CollectionRepository;
use App\Catalogue\Domain\ProductRepository;
use App\Sales\Application\CartLine;
use App\Sales\Application\CartPricer;
use App\Sales\Domain\OrderRepository;
use App\Sales\Domain\ReservationRepository;
use App\Sales\Domain\ShippingZoneRepository;
use App\Shared\Domain\Locale;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Clock\MockClock;

final class CartPricerTest extends TestCase
{
    public function testASkuOfDigitsIsAskedForAsText(): void
    {
        $products = $this->createMock(ProductRepository::class);
        $products->expects(self::once())->method('forSaleWithSkus')->with(false, self::identicalTo(['4006381', 'STI-MOTH']))->willReturn([]);
        $catalogue = new CatalogueQueries($products, self::createStub(CategoryRepository::class), new HeldUnits(self::createStub(OrderRepository::class), self::createStub(ReservationRepository::class), new MockClock()), self::createStub(CollectionRepository::class));

        (new CartPricer($catalogue, self::createStub(ShippingZoneRepository::class)))->quote([new CartLine('4006381', 1), new CartLine('STI-MOTH', 1)], null, false, Locale::En);
    }
}
