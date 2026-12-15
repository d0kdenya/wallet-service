const port = process.env.PORT ?? 3000;

try {
  const response = await fetch(
    `http://127.0.0.1:${port}/graphql`,
    {
      method: "POST",
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: '{ ping }',
      }),
      signal: AbortSignal.timeout(4000),
    },
  );

  const body = await response.json();

  if (!response.ok || body.data?.ping !== 'pong') {
    throw new Error('Unexpected healthcheck response!')
  }
} catch (error) {
  console.error("Healthcheck failed: ", error);
  process.exitCode = 1;
}