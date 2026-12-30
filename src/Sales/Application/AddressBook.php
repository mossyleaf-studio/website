<?php

declare(strict_types=1);

namespace App\Sales\Application;

interface AddressBook
{
    /** @return list<AddressSuggestion>|null */
    public function search(string $query): ?array;
}
