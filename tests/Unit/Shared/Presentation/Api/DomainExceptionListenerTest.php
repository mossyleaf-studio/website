<?php

declare(strict_types=1);

namespace App\Tests\Unit\Shared\Presentation\Api;

use App\Sales\Domain\Exception\CartOutdated;
use App\Sales\Domain\Exception\EmptyCart;
use App\Sales\Domain\Exception\OrderAwaitingPayment;
use App\Sales\Domain\Exception\PaymentUnavailable;
use App\Shared\Domain\Exception\InvalidLinkUrl;
use App\Shared\Domain\Exception\NotFound;
use App\Shared\Presentation\Api\DomainExceptionListener;
use App\Storefront\Domain\Exception\ShopNotReady;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\HttpKernelInterface;
use Symfony\Contracts\Translation\TranslatorInterface;

final class DomainExceptionListenerTest extends TestCase
{
    /** @return iterable<string, array{\Throwable, int, string, array<string, mixed>}> */
    public static function refusals(): iterable
    {
        yield 'something missing' => [new NotFound('order', '1'), 404, 'shared.not_found', []];
        yield 'an outdated cart' => [new CartOutdated(), 409, 'sales.cart_outdated', []];
        yield 'an order awaiting payment' => [new OrderAwaitingPayment(), 409, 'sales.order_awaiting_payment', []];
        yield 'a payment provider down' => [new PaymentUnavailable(), 503, 'sales.payment_unavailable', []];
        yield 'a shop not ready' => [new ShopNotReady(['shipping', 'privacy']), 422, 'content.shop_not_ready', ['blockers' => ['shipping', 'privacy']]];
        yield 'a link that is not https' => [new InvalidLinkUrl('http://example.com'), 422, 'content.invalid_link_url', []];
        yield 'any other refusal' => [new EmptyCart(), 422, 'sales.empty_cart', []];
    }

    /** @param array<string, mixed> $extra */
    #[DataProvider('refusals')]
    public function testARefusalIsAnsweredWithItsStatusAndCode(\Throwable $refusal, int $status, string $code, array $extra): void
    {
        $response = self::answer($refusal);

        self::assertNotNull($response);
        self::assertSame($status, $response->getStatusCode());
        $problem = json_decode((string) $response->getContent(), true, flags: \JSON_THROW_ON_ERROR);
        self::assertIsArray($problem);
        self::assertSame(['title' => 'problem.business_rule', 'status' => $status, 'detail' => $code, 'code' => $code, ...$extra], $problem);
    }

    public function testAnythingElseIsLeftAlone(): void
    {
        self::assertNull(self::answer(new \DomainException('not ours')));
    }

    private static function answer(\Throwable $thrown): ?Response
    {
        $event = new ExceptionEvent(self::createStub(HttpKernelInterface::class), new Request(), HttpKernelInterface::MAIN_REQUEST, $thrown);
        $translator = self::createStub(TranslatorInterface::class);
        $translator->method('trans')->willReturnArgument(0);
        (new DomainExceptionListener($translator))($event);

        return $event->getResponse();
    }
}
