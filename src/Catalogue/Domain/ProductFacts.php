<?php

declare(strict_types=1);

namespace App\Catalogue\Domain;

final class ProductFacts
{
    /** @return list<array{label: string, value: string}> */
    public static function rows(string $facts): array
    {
        return array_values(array_filter(array_map(self::row(...), self::lines($facts))));
    }

    /** @return array{number: int, text: string}|null */
    public static function firstWrongLine(string $facts): ?array
    {
        foreach (self::lines($facts) as $index => $line) {
            if ('' !== mb_trim($line) && null === self::row($line)) {
                return ['number' => $index + 1, 'text' => mb_trim($line)];
            }
        }

        return null;
    }

    /** @return list<string> */
    private static function lines(string $facts): array
    {
        return explode("\n", str_replace(["\r\n", "\r"], "\n", $facts));
    }

    /** @return array{label: string, value: string}|null */
    private static function row(string $line): ?array
    {
        $parts = explode(':', $line, 2);
        $label = mb_trim($parts[0]);
        $value = mb_trim($parts[1] ?? '');

        return '' === $label || '' === $value ? null : ['label' => $label, 'value' => $value];
    }
}
