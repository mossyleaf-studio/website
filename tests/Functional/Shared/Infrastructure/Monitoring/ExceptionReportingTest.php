<?php

declare(strict_types=1);

namespace App\Tests\Functional\Shared\Infrastructure\Monitoring;

use App\Shared\Domain\Exception\NotFound;
use App\Shared\Infrastructure\Monitoring\FakeErrorTransport;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\RunInSeparateProcess;
use Sentry\SentrySdk;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\HttpKernel\Event\ControllerEvent;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\KernelEvents;

final class ExceptionReportingTest extends WebTestCase
{
    private const string DSN = 'https://public@glitchtip.test/1';

    protected function tearDown(): void
    {
        $this->setEnvironment('SENTRY_DSN', null);
        $this->setEnvironment('SENTRY_RELEASE', null);
        parent::tearDown();
    }

    public function testAnUnhandledExceptionIsCapturedWithItsReleaseAndRoute(): void
    {
        $this->setEnvironment('SENTRY_DSN', self::DSN);
        $this->setEnvironment('SENTRY_RELEASE', 'v2026.12.17.1000');
        $client = self::createClient();

        $this->requestFailingWith($client, new \RuntimeException('boom'));

        self::assertResponseStatusCodeSame(500);
        $events = $this->events();
        self::assertCount(1, $events);
        self::assertSame('v2026.12.17.1000', $events[0]->getRelease());
        self::assertSame('robots', $events[0]->getTags()['route']);
    }

    #[RunInSeparateProcess]
    public function testNothingLeavesTheRequestOrTheUser(): void
    {
        $this->setEnvironment('SENTRY_DSN', self::DSN);
        $client = self::createClient();

        $this->requestFailingWith($client, new \RuntimeException('boom'), ['Cookie' => 'secret=1', 'Authorization' => 'Bearer x'], '/robots.txt?code=secret');

        $request = $this->events()[0]->getRequest();
        self::assertSame([], array_intersect_key($request, array_flip(['headers', 'cookies', 'data', 'query_string'])));
        self::assertIsString($request['url']);
        self::assertStringNotContainsString('?', $request['url']);
        self::assertNull($this->events()[0]->getUser());
    }

    /**
     * @return iterable<string, array{\Throwable, int}>
     */
    public static function expectedFailures(): iterable
    {
        yield 'domain exception' => [new NotFound('product', 'x'), 404];
        yield 'not found' => [new NotFoundHttpException(), 404];
    }

    #[DataProvider('expectedFailures')]
    public function testAnAnsweredFailureIsNotReported(\Throwable $exception, int $status): void
    {
        $this->setEnvironment('SENTRY_DSN', self::DSN);
        $client = self::createClient();

        $this->requestFailingWith($client, $exception);

        self::assertResponseStatusCodeSame($status);
        self::assertSame([], $this->events());
    }

    public function testNothingIsSentWithAnEmptyDsn(): void
    {
        $this->setEnvironment('SENTRY_DSN', '');
        $client = self::createClient();

        $this->requestFailingWith($client, new \RuntimeException('boom'));

        self::assertResponseStatusCodeSame(500);
        self::assertNull(SentrySdk::getCurrentHub()->getClient()?->getOptions()->getDsn());
    }

    /**
     * @param array<string, string> $server
     */
    private function requestFailingWith(KernelBrowser $client, \Throwable $exception, array $server = [], string $uri = '/robots.txt'): void
    {
        self::getContainer()->get('event_dispatcher')->addListener(KernelEvents::CONTROLLER, static function (ControllerEvent $event) use ($exception): void {
            if ($event->isMainRequest()) {
                throw $exception;
            }
        });

        $client->request('GET', $uri, server: array_combine(
            array_map(static fn (string $name): string => 'HTTP_'.strtoupper($name), array_keys($server)),
            $server,
        ));
    }

    /**
     * @return list<\Sentry\Event>
     */
    private function events(): array
    {
        return self::getContainer()->get(FakeErrorTransport::class)->events();
    }

    private function setEnvironment(string $name, ?string $value): void
    {
        if (null === $value) {
            unset($_ENV[$name], $_SERVER[$name]);
            putenv($name);

            return;
        }

        $_ENV[$name] = $_SERVER[$name] = $value;
        putenv($name.'='.$value);
    }
}
