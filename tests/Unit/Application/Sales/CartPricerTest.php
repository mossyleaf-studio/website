<?php

declare(strict_types=1);

namespace App\Tests\Unit\Application\Sales;

use App\Application\Catalogue\CatalogueQueries;
use App\Application\Catalogue\HeldUnits;
use App\Application\Sales\CartLine;
use App\Application\Sales\CartPricer;
use App\Domain\Catalogue\CategoryRepository;
use App\Domain\Catalogue\CollectionRepository;
use App\Domain\Catalogue\ProductRepository;
use App\Domain\Sales\OrderRepository;
use App\Domain\Sales\ReservationRepository;
use App\Domain\Sales\ShippingZoneRepository;
use App\Domain\Shared\Locale;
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
