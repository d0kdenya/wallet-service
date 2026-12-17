# Decisions

Why this project is built the way it is, in the owner's own words. Each
`<!-- OWNER: ... -->` block is for you to replace with your answer.

## Money type

Chosen: `NUMERIC(18, 2), Prisma Decimal and GraphQL String`.

Using `Float` can lead to errors in monetary arithmetic.
Decimal preserves precision, while String prevents it from being lost when passed through GraphQL.

## Primary keys and seed data

Chosen: `SERIAL ids with sequence synchronization after seed migrations`.

There was no need to replace SERIAL with UUID. Sequence synchronization prevents identity conflicts after seed data is inserted.

## Balance and available

Chosen: `Ledger-based calculation with completed transactions and outstanding holds`.

Pending transactions should not alter the actual balance, but outgoing holds must restrict available funds, preventing them from being spent again.

## Monthly stats

Chosen: `UTC calendar months, grouped by currency, excluding own-account transfers`.

UTC eliminates dependence on the server's time zone. Separating currencies prevents the aggregation of incomparable monetary amounts.
Internal transfers do not constitute income or expense for the user.

## Mutations and concurrency

Chosen: `PostgreSQL transactions, READ COMMITTED isolation, ordered row-level locks and distributed idempotency`.

Local locks do not keep the two replicas in sync. PostgreSQL locks solve this problem, and the uniform acquisition order reduces the risk of deadlock.
Idempotency prevents repeated operations with the same key.

## Nested data in GraphQL

Chosen: `	Field resolvers with batched account transaction loading`.

Field resolvers make it possible to avoid loading unused branches of a GraphQL graph. Batch fetching of transactions prevents the N+1 problem when dealing with accounts.
At the same time, the full history is still loaded in order to calculate balances.

## Database initialization

Chosen: `Dedicated migration container with startup dependencies`.

A separate migrations container ensures that, within a given Compose run, the application services will only start once the database has been successfully prepared.

## Dockerfile

Chosen: `Multi-stage build with production dependencies and non-root runtime`.

Multi-stage builds separate the build environment from the runtime. Running as a non-privileged user enhances security.

## Template conventions

Chosen: `Adjusted to match the implemented architecture`.

A microservices architecture is overkill for an application like this. A modular monolith is easier to maintain and deploy, while still preserving a separation of concerns.
I opted against using a local cache due to the difficulty of ensuring consistency across replicas.

## What I delegated

Chosen: `Nothing`

The entire development process was carried out independently. The use of AI was excluded.
