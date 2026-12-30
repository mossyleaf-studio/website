<?php

declare(strict_types=1);

namespace App\Catalogue\Application\ReplaceCatalogue;

use App\Convention\Application\ReplaceEvents\PushedEvent;

final readonly class ReplaceCatalogue
{
    /**
     * @param list<PushedProduct>    $products
     * @param list<string>           $leftOut
     * @param list<PushedEvent>|null $events
     */
    public function __construct(public array $products, public array $leftOut = [], public ?array $events = null)
    {
    }
}
