<?php

declare(strict_types=1);

namespace App\Sales\Domain;

use App\Shared\Domain\ItemLength;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Types\UlidType;
use Symfony\Component\Uid\Ulid;

#[ORM\Entity]
#[ORM\Table(name: 'shop_order_line')]
class OrderLine
{
    #[ORM\Id]
    #[ORM\Column(type: UlidType::NAME, unique: true)]
    private Ulid $id;

    #[ORM\ManyToOne(targetEntity: Order::class, inversedBy: 'lines')]
    #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
    private Order $order;

    #[ORM\Column(length: ItemLength::SKU)]
    private string $sku;

    #[ORM\Column(length: ItemLength::DISPLAY_NAME)]
    private string $name;

    #[ORM\Column(length: ItemLength::DISPLAY_NAME)]
    private string $title;

    #[ORM\Column(length: ItemLength::VARIANT_NAME, nullable: true)]
    private ?string $variant;

    #[ORM\Column]
    private int $unitPrice;

    #[ORM\Column]
    private int $quantity;

    #[ORM\Column]
    private int $position;

    #[ORM\Column(nullable: true)]
    private ?int $taken = null;

    #[ORM\Column(type: UlidType::NAME, nullable: true)]
    private ?Ulid $productId;

    public function __construct(Order $order, Ulid $productId, string $sku, string $name, string $title, ?string $variant, int $unitPrice, int $quantity, int $position)
    {
        $this->id = new Ulid();
        $this->order = $order;
        $this->productId = $productId;
        $this->sku = $sku;
        $this->name = $name;
        $this->title = $title;
        $this->variant = $variant;
        $this->unitPrice = $unitPrice;
        $this->quantity = $quantity;
        $this->position = $position;
    }

    public function productId(): ?Ulid
    {
        return $this->productId;
    }

    public function sku(): string
    {
        return $this->sku;
    }

    public function name(): string
    {
        return $this->name;
    }

    public function title(): string
    {
        return $this->title;
    }

    public function variant(): ?string
    {
        return $this->variant;
    }

    public function unitPrice(): int
    {
        return $this->unitPrice;
    }

    public function quantity(): int
    {
        return $this->quantity;
    }

    public function take(int $units): int
    {
        return $this->taken = max(0, min($units, $this->quantity));
    }

    public function taken(): int
    {
        return $this->taken ?? 0;
    }

    public function total(): int
    {
        return $this->unitPrice * $this->quantity;
    }
}
