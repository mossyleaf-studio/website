<?php

declare(strict_types=1);

namespace App\Sales\Application;

use App\Catalogue\Application\CatalogueQueries;
use App\Catalogue\Application\ShopProductView;
use App\Catalogue\Application\ShopVariantView;
use App\Sales\Domain\Country;
use App\Sales\Domain\Exception\CartTooLarge;
use App\Sales\Domain\ShippingZoneRepository;
use App\Sales\Domain\Zone;
use App\Shared\Domain\Locale;

final readonly class CartPricer
{
    public const int MAX_LINES = 30;
    public const int MAX_QUANTITY = 10;

    public function __construct(
        private CatalogueQueries $catalogue,
        private ShippingZoneRepository $zones,
    ) {
    }

    /** @param list<CartLine> $lines */
    public function quote(array $lines, ?string $country, bool $preview, Locale $locale, ?string $cart = null, bool $ownOrdersHold = false): Quote
    {
        $wanted = self::merge($lines);
        if (\count($wanted) > self::MAX_LINES) {
            throw new CartTooLarge(self::MAX_LINES);
        }
        $zone = null === $country ? null : $this->zones->get(Zone::of(Country::of($country)));
        [$kept, $issues] = self::keepAvailable($wanted, $this->offers(array_map(strval(...), array_keys($wanted)), $preview, $cart, $ownOrdersHold), $locale);

        $goods = array_sum(array_map(static fn (QuoteLine $line): int => $line->lineTotal, $kept));
        $units = array_sum(array_map(static fn (QuoteLine $line): int => $line->quantity, $kept));
        $shipping = null === $zone ? null : ShippingQuote::of($zone, $goods, $units);
        $deliverable = null !== $zone && $zone->isEnabled();

        return new Quote($kept, $issues, $goods, $shipping, $deliverable, $goods + ($deliverable ? $shipping->price : 0), $units);
    }

    /**
     * @param array<string, int>                                     $wanted
     * @param array<string, array{ShopProductView, ShopVariantView}> $offers
     *
     * @return array{list<QuoteLine>, list<QuoteIssue>}
     */
    private static function keepAvailable(array $wanted, array $offers, Locale $locale): array
    {
        $kept = [];
        $issues = [];
        foreach ($wanted as $sku => $quantity) {
            $sku = (string) $sku;
            [$product, $variant] = $offers[$sku] ?? [null, null];
            if (null === $product || 0 === $variant->available) {
                $issues[] = QuoteIssue::removed($sku, $product?->title->in($locale));
                continue;
            }

            $title = $product->title->in($locale);
            $allowed = min($quantity, $variant->available, self::MAX_QUANTITY);
            if ($allowed < $quantity) {
                $issues[] = QuoteIssue::reduced($sku, $title);
            }
            $kept[] = new QuoteLine($product->sourceId, $sku, $product->displayName, $title, $variant->name, $variant->price, $allowed, $variant->price * $allowed, $product->slug, $product->photos[0] ?? null, $variant->available);
        }

        return [$kept, $issues];
    }

    /**
     * @param list<CartLine> $lines
     *
     * @return array<string, int>
     */
    private static function merge(array $lines): array
    {
        $wanted = [];
        foreach ($lines as $line) {
            $wanted[$line->sku] = self::bounded(($wanted[$line->sku] ?? 0) + self::bounded($line->quantity));
        }

        return $wanted;
    }

    private static function bounded(int $quantity): int
    {
        return max(1, min($quantity, self::MAX_QUANTITY + 1));
    }

    /**
     * @param list<string> $skus
     *
     * @return array<string, array{ShopProductView, ShopVariantView}>
     */
    private function offers(array $skus, bool $preview, ?string $cart, bool $ownOrdersHold): array
    {
        $offers = [];
        foreach ($this->catalogue->cartProducts($skus, $preview, $cart, $ownOrdersHold) as $product) {
            foreach ($product->variants as $variant) {
                $offers[$variant->sku] = [$product, $variant];
            }
        }

        return $offers;
    }
}
