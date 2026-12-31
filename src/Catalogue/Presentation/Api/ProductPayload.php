<?php

declare(strict_types=1);

namespace App\Catalogue\Presentation\Api;

use App\Catalogue\Domain\Product;
use App\Catalogue\Domain\ProductFacts;
use Symfony\Component\Validator\Constraints as Assert;
use Symfony\Component\Validator\Context\ExecutionContextInterface;

final readonly class ProductPayload
{
    public function __construct(
        #[Assert\Length(max: Product::MAX_TITLE, maxMessage: 'text.too_long')]
        public string $title = '',
        #[Assert\Length(max: Product::MAX_TITLE, maxMessage: 'text.too_long')]
        public string $titleFr = '',
        #[Assert\Length(max: Product::MAX_DESCRIPTION, maxMessage: 'text.too_long')]
        public string $description = '',
        #[Assert\Length(max: Product::MAX_DESCRIPTION, maxMessage: 'text.too_long')]
        public string $descriptionFr = '',
        public string $slug = '',
        #[Assert\Length(max: Product::MAX_FACTS, maxMessage: 'text.too_long')]
        public string $facts = '',
        #[Assert\Length(max: Product::MAX_FACTS, maxMessage: 'text.too_long')]
        public string $factsFr = '',
    ) {
    }

    #[Assert\Callback]
    public function factsLines(ExecutionContextInterface $context): void
    {
        foreach (['facts' => $this->facts, 'factsFr' => $this->factsFr] as $field => $facts) {
            $wrong = ProductFacts::firstWrongLine($facts);
            if (null !== $wrong) {
                $context->buildViolation('facts.line')->setParameter('{{ number }}', (string) $wrong['number'])->setParameter('{{ line }}', $wrong['text'])->atPath($field)->addViolation();
            }
        }
    }
}
