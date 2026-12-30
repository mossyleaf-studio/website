<?php

declare(strict_types=1);

namespace App\Content\Domain;

use App\Shared\Domain\Exception\EmptyText;
use App\Shared\Domain\Exception\TextTooLong;
use App\Shared\Domain\HttpsUrl;
use App\Shared\Domain\Orderable;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Types\UlidType;
use Symfony\Component\Uid\Ulid;

#[ORM\Entity]
#[ORM\Table(name: 'link')]
class Link implements Orderable
{
    public const int MAX_TITLE = 60;
    public const int MAX_DESCRIPTION = 120;
    public const int MAX_URL = 500;

    #[ORM\Id]
    #[ORM\Column(type: UlidType::NAME, unique: true)]
    private Ulid $id;

    #[ORM\Column(length: self::MAX_TITLE)]
    private string $title;

    #[ORM\Column(length: self::MAX_DESCRIPTION)]
    private string $description;

    #[ORM\Column(length: self::MAX_TITLE, options: ['default' => ''])]
    private string $titleFr = '';

    #[ORM\Column(length: self::MAX_DESCRIPTION, options: ['default' => ''])]
    private string $descriptionFr = '';

    #[ORM\Column(length: self::MAX_URL)]
    private string $url;

    #[ORM\Column(length: 16, enumType: TapeTone::class)]
    private TapeTone $tape;

    #[ORM\Column]
    private int $position;

    private function __construct(int $position)
    {
        $this->id = new Ulid();
        $this->position = $position;
    }

    public static function create(string $title, string $description, string $url, TapeTone $tape, int $position, ?string $titleFr = null, ?string $descriptionFr = null): self
    {
        $link = new self($position);
        $link->edit($title, $description, $url, $tape, $titleFr, $descriptionFr);

        return $link;
    }

    public function edit(string $title, string $description, string $url, TapeTone $tape, ?string $titleFr = null, ?string $descriptionFr = null): void
    {
        $this->title = self::text('link_title', $title, self::MAX_TITLE);
        $this->description = self::text('link_description', $description, self::MAX_DESCRIPTION);
        $this->titleFr = self::optional('link_title_fr', $titleFr, self::MAX_TITLE, $this->titleFr);
        $this->descriptionFr = self::optional('link_description_fr', $descriptionFr, self::MAX_DESCRIPTION, $this->descriptionFr);
        $this->url = HttpsUrl::check($url, self::MAX_URL);
        $this->tape = $tape;
    }

    public function moveTo(int $position): void
    {
        $this->position = $position;
    }

    public function id(): Ulid
    {
        return $this->id;
    }

    public function title(): string
    {
        return $this->title;
    }

    public function description(): string
    {
        return $this->description;
    }

    public function titleFr(): string
    {
        return $this->titleFr;
    }

    public function descriptionFr(): string
    {
        return $this->descriptionFr;
    }

    public function url(): string
    {
        return $this->url;
    }

    public function tape(): TapeTone
    {
        return $this->tape;
    }

    public function position(): int
    {
        return $this->position;
    }

    private static function text(string $field, string $value, int $max): string
    {
        $value = trim($value);
        if ('' === $value) {
            throw new EmptyText($field);
        }
        if (mb_strlen($value) > $max) {
            throw new TextTooLong($field, $max);
        }

        return $value;
    }

    private static function optional(string $field, ?string $value, int $max, string $unchanged): string
    {
        if (null === $value) {
            return $unchanged;
        }
        $value = trim($value);
        if (mb_strlen($value) > $max) {
            throw new TextTooLong($field, $max);
        }

        return $value;
    }
}
