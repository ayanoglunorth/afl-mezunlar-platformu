<div align="center">
  <img src="public/afl-logo.svg" alt="AFL Mezunlar Platformu" width="112" />

  # AFL Mezunlar Platformu

  **The alumni network for Akhisar Science High School, in production at [aflmezunlar.org](https://aflmezunlar.org).**
</div>

A community platform that connects Akhisar Science High School alumni and current students. Members are verified before they get in, students are matched with alumni who have been through the university entrance exam (YKS), and everyone shares one forum, direct messages and community rooms. The interface is in Turkish.

## How mentor matching works

Students choose their target universities and degree programs. The platform filters out unavailable mentors before ranking the remaining candidates. Each recommendation explains the match, for example by highlighting a shared degree program.

**Example with fictional data.** Two alumni studied at the same university. One already mentors five students and has set a limit of five. Only the second can appear in the recommendations, provided they meet the other requirements.

[See how mentors are ranked](src/lib/matching-engine.ts)

## What it does

- Verified membership. Sign-ups go through a review step, so the member list stays limited to people from the school.
- YKS mentorship. Students are matched with suitable alumni, and each mentorship is tracked from the first match.
- Messaging. Direct messages, community rooms and live notifications.
- Forum. Categories, tags, replies, reactions, and an anonymous posting option.
- Admin tools. Membership review, moderation, an audit log, and CSV import and export for member data.
- Email. Scheduled notification emails through AWS SES, triggered by a Cloudflare cron.

## Stack

Next.js 16 (App Router) and React 19 in TypeScript, Tailwind CSS 4, Supabase for Postgres and auth with Row Level Security, deployed to Cloudflare Workers through OpenNext.

Access rules live in the database rather than in route handlers. All 33 tables have Row Level Security enabled, and the schema and policies are versioned in [`supabase/migrations`](supabase/migrations) (90 migrations).

## Run it locally

You need Node.js 20 or newer and a Supabase project. AWS SES is optional and only needed for email.

```bash
git clone https://github.com/ayanoglunorth/afl-mezunlar-platformu.git
cd afl-mezunlar-platformu
npm install
cp .env.example .env.local
npm run dev
```

Apply the files in `supabase/migrations` to your project in numeric order, then open `http://localhost:3000`.

| Variable | Use |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase project URL and the public client key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only admin operations. Never expose it to the client |
| `NEXT_PUBLIC_SITE_URL` | Public URL of the app |
| `AWS_SES_REGION`, `AWS_SES_ACCESS_KEY_ID`, `AWS_SES_SECRET_ACCESS_KEY`, `EMAIL_FROM` | Outgoing email |
| `NOTIFICATION_CRON_SECRET` | Authenticates the scheduled notification endpoints |

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run lint` | ESLint |
| `npm run build` | Next.js and OpenNext production build |
| `npm run preview` | Run the Workers build locally |
| `npm run deploy` | Deploy to Cloudflare Workers |

## Contributing

Open an issue before a larger change. Pull requests should pass lint, the TypeScript check and a production build.

## License

[MIT](LICENSE)
