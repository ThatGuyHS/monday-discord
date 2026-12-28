# monday-discord

Posts changes on a Monday.com board to a Discord channel. It runs as a serverless function on Vercel, or as a small Node server on your own machine.

| Monday event | Discord message |
|---|---|
| A column value changes | Item, column, previous value and new value |
| An item is created | Item and board |
| Anything else you subscribe to | A short message with the event type |

## Setup

You need Node 22.9 or newer.

```sh
npm install
cp .env.example .env
```

Create a webhook in Discord (Channel settings > Integrations > Webhooks) and put its URL in `.env` as `DISCORD_WEBHOOK_URL`. On Vercel, add the same variable to the project instead.

Then create a webhook on your Monday board that points to:

```
https://your-domain.com/api/webhook
```

Subscribe it to `change_column_value`, `create_item`, or both.

## Run it locally

```sh
npm start      # http://localhost:3000
npm run dev    # restarts when a file changes
npm test
```

Monday has to reach your machine, so use a tunnel such as `ngrok http 3000`. The tests start a fake Discord server and check the messages, using payloads shaped like the ones in [Monday's webhook docs](https://developer.monday.com/api-reference/reference/webhooks).

## Limitation

The endpoint doesn't check who is calling it. Anyone who knows the URL can post to your Discord channel, so keep it private.

## License

MIT
