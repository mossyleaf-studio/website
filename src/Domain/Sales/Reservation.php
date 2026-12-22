<?php

declare(strict_types=1);

namespace App\Domain\Sales;

use App\Domain\Catalogue\ProductVariant;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Types\UlidType;
use Symfony\Component\Uid\Ulid;

#[ORM\Entity]
#[ORM\Table(name: 'shop_reservation')]
#[ORM\UniqueConstraint(columns: ['cart', 'sku'])]
class Reservation
{
    public const string HOLD = '+1 hour';
    public const int CART_LENGTH = 32;
    public const string CART_PATTERN = '/^[0-9a-f]{32}$/';

    #[ORM\Id]
    #[ORM\Column(type: UlidType::NAME, unique: true)]
    private Ulid $id;

    #[ORM\Column(length: self::CART_LENGTH)]
    private string $cart;

    #[ORM\Column(length: ProductVariant::MAX_SKU)]
    private string $sku;

    #[ORM\Column]
    private int $quantity;

    #[ORM\Column]
    private \DateTimeImmutable $expiresAt;

    public static function place(string $cart, string $sku, int $quantity, \DateTimeImmutable $now): self
    {
        $reservation = new self();
        $reservation->id = new Ulid();
        $reservation->cart = $cart;
        $reservation->sku = $sku;
        $reservation->quantity = $quantity;
        $reservation->expiresAt = $now->modify(self::HOLD);

        return $reservation;
    }

    public function change(int $quantity, \DateTimeImmutable $now): void
    {
        if ($quantity > $this->quantity) {
            $this->expiresAt = $now->modify(self::HOLD);
        }
        $this->quantity = $quantity;
    }

    public function sku(): string
    {
        return $this->sku;
    }

    public function quantity(): int
    {
        return $this->quantity;
    }

    public function expiresAt(): \DateTimeImmutable
    {
        return $this->expiresAt;
    }
}
