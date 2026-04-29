# Chat scaling notes for v11

## What is implemented now

- SSE stream for live chat updates
- server-side unread counters
- channel chat and direct messages
- reply-to-message support
- moderator tools
- admin role assignment

## Why this is better than polling

The old version asked the server for updates every few seconds.
In v11, connected clients receive chat events only when something changes.
That reduces redundant requests and makes unread badges and direct messages feel instant.

## Current limits

The project still stores chat history in `data/mushroom-db.json`.
This is acceptable for MVP and small online on one Node.js instance, but it is not the final architecture for a large audience.

## Recommended next production step

1. Move chat messages and moderation tables to PostgreSQL.
2. Use Redis Pub/Sub or Redis Streams for fan-out between multiple Node.js instances.
3. Keep SSE or move to WebSocket if you need richer duplex real-time features.
4. Add rate limiting and anti-spam per user and per IP.
5. Add message pagination from database indexes instead of JSON array slicing.
6. Add audit logs for moderator/admin actions.
7. Split private messages and public channels into separate storage/query paths.
