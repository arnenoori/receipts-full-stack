# Receipts

Take a photo of a receipt. Receipts reads it, sorts what you bought into categories, and shows what is left of this month's budget. You can also ask it questions about your spending.

Live at [receipts.boo](https://receipts.boo). There is also a [demo video from 2023](https://youtu.be/-qDquOm4krM), which shows the old design.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/receipt-dark.png">
  <img src="assets/receipt-light.png" alt="A photo of a receipt next to its items, with the category, quantity and price of each and the total">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/budget-dark.png">
  <img src="assets/budget-light.png" alt="The budget page: $1,309.44 left in December, and one line per category with what was spent, budgeted and left">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/receipts-dark.png">
  <img src="assets/receipts-light.png" alt="The list of receipts with merchant, description, date and total">
</picture>

The receipts in these pictures are made up.

## Run it

You need Node 22 and accounts with [PlanetScale](https://planetscale.com), [Clerk](https://clerk.com), [UploadThing](https://uploadthing.com) and [OpenAI](https://platform.openai.com). In PlanetScale, create a MySQL database and turn on "Allow foreign key constraints" in its settings.

```sh
git clone https://github.com/arnenoori/receipts-full-stack
cd receipts-full-stack
npm install
cp .env.example .env.local   # then fill it in
npm run db:push              # creates the tables in an empty database; answer Yes
npm run dev
```

The app opens at http://localhost:3000.

An existing database gets its changes from the files in `server/db/migrations`, in order. Each file says what it does.

## Check a change

| Command | What it does |
| --- | --- |
| `npm run check-types` | TypeScript |
| `npm run lint` | ESLint with the Next.js rules |
| `npm test` | Tests, mostly about money and reading receipts |
| `npm run build` | Production build; needs the settings from `.env.local` |

GitHub runs all four on every pull request.

## Where things are

| Path | What is there |
| --- | --- |
| `app/(landing)` | The home page. It needs no sign-in and is built once |
| `app/s` | The app: receipts, budget and chat |
| `app/api` | The endpoints for data, chat and uploads |
| `middleware.ts`, `lib/paths.ts` | Which page needs a sign-in |
| `server/api/routers` | What the pages can ask for and change |
| `server/spending.ts` | This month's totals, for the budget page and the chat |
| `server/openai.ts` | The one place that names the AI model |
| `server/read-receipt.ts` | Turning a photo into a list of items |
| `server/db/schema.ts` | The tables |

It is a [Next.js](https://nextjs.org) app in TypeScript, with [tRPC](https://trpc.io) between the pages and the server, [Drizzle](https://orm.drizzle.team) for the database, and [Tailwind CSS](https://tailwindcss.com) with [shadcn/ui](https://ui.shadcn.com) for the interface.

## Good to know

- A receipt counts in the month it was added, and months run on UTC.
- "Price each" times quantity is what a line costs. Goods sold by weight are stored as one item at the full price.

## Who made it

Built in 2023 by [these people](https://github.com/arnenoori/receipts-full-stack/graphs/contributors) as a university project.
