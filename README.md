# monday-discord

Webhook integration that forwards Monday.com board events to a Discord channel.

## Supported Events

- **Status changes** — posts an embed when any item's status column is updated
- **New items** — posts an embed when a new item is created on a board

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Fill in your `.env`:

- `DISCORD_WEBHOOK_URL` — Create a webhook in Discord: Channel Settings > Integrations > Webhooks
- `MONDAY_SIGNING_SECRET` — Found in your Monday.com app settings
- `PORT` — defaults to 3000

### 3. Run the server

```bash
npm start        # production
npm run dev      # with auto-reload (Node 18+)
```

### 4. Expose your server

For local development, use a tunnel like [ngrok](https://ngrok.com):

```bash
ngrok http 3000
```

### 5. Create a Monday.com webhook

In your Monday.com app or via the API, create a webhook pointing to:

```
https://your-domain.com/webhook
```

Subscribe to the events you want (`change_column_value`, `create_item`).

## API

| Route         | Method | Description                  |
|---------------|--------|------------------------------|
| `/`           | GET    | Health check                 |
| `/webhook`    | POST   | Monday.com webhook endpoint  |
