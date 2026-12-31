<?php

declare(strict_types=1);

namespace App\Catalogue\Domain;

use App\Shared\Domain\Exception\TextTooLong;
use App\Shared\Domain\Translation;
use Doctrine\ORM\Mapping as ORM;

trait ProductTexts
{
    #[ORM\Embedded(class: Translation::class, columnPrefix: 'title_')]
    private Translation $title;

    #[ORM\Embedded(class: Translation::class, columnPrefix: 'description_')]
    private Translation $description;

    #[ORM\Embedded(class: Translation::class, columnPrefix: 'facts_')]
    private Translation $facts;

    public function describe(Translation $title, Translation $description, Translation $facts): void
    {
        if ($title->exceeds(self::MAX_TITLE)) {
            throw new TextTooLong('product_title', self::MAX_TITLE);
        }
        if ($description->exceeds(self::MAX_DESCRIPTION)) {
            throw new TextTooLong('product_description', self::MAX_DESCRIPTION);
        }
        if ($facts->exceeds(self::MAX_FACTS)) {
            throw new TextTooLong('product_facts', self::MAX_FACTS);
        }

        $this->title = $title;
        $this->description = $description;
        $this->facts = $facts;
    }

    public function title(): Translation
    {
        return $this->title;
    }

    public function description(): Translation
    {
        return $this->description;
    }

    public function facts(): Translation
    {
        return $this->facts;
    }
}
