# Dearly

**Some feelings deserve more than a text message.** A React + TypeScript apology website with a private writing desk and an animated recipient experience.

## Run it

```bash
npm ci
npm run dev
```

Open `http://127.0.0.1:5173`. The landing page, example letter (`/p/demo`), editor, local drafts, and preview work before you connect Sanity. Local drafts stay in the same browser and device; do not rely on them as a backup.

```bash
npm run build
```

## What you can create

- A letter for a partner, friend, or family member, with editable intro, apology, promises, closing, and an optional question.
- Up to ten captioned photos, optional music (none, a track from your reusable Studio music library, or an MP3 uploaded for one letter), and a choice of Rosewater, Sunday morning, or After hours.
- A published, unlisted `/p/<random-token>` link with an animated envelope, memories, step by step reading, and optional replies.
- A writing desk to edit, preview, publish, unpublish, copy links, read replies, and delete letters.

The sample writing and illustrations are placeholders. Replace them with your own specific words and photographs before sharing. Replies never ask a recipient to forgive or respond.

## Connect your existing Sanity project

You can use a **different Sanity project** for Dearly. Put that project's ID in `SANITY_PROJECT_ID`; do not use the portfolio project's ID unless you deliberately want both in one project. Dearly requires a **private** dataset for letters and replies. Sanity's current Free plan supports only public datasets; private datasets require Growth or higher. A new project's Growth trial can end and convert a private dataset to public, at which point Dearly's API will refuse requests until the dataset is private again. Sanity asset URLs are public to anyone holding them, even with a private dataset, so avoid uploading media that must remain strictly confidential. A share link is unlisted, not a password gate.

1. In [Sanity Manage](https://www.sanity.io/manage), open your new Dearly project. Copy its **Project ID** from the project overview or API settings. In **Datasets**, create a **private** dataset named `dearly`. If you already created `production`, you may use that name instead, provided its visibility is **private** and the app's `SANITY_DATASET` matches. Private datasets require Growth or higher for ongoing use.
2. Create an API token with read and write access scoped to the Dearly dataset. Keep it secret. Do not create a browser token. For the portfolio Studio to edit the private dataset, your signed in Sanity account needs access to it.
3. Make a copy of `.env.example` as `.env.local`. Set your **new project's ID** in `SANITY_PROJECT_ID`, your private dataset's name in `SANITY_DATASET`, the token in `SANITY_API_TOKEN`, `SANITY_PRIVATE_DATASET_CONFIRMED=true`, a unique `ADMIN_PASSWORD` of at least 8 characters, `SESSION_SECRET` from `openssl rand -hex 32`, and `APP_ORIGIN=http://127.0.0.1:5173`. Restart `npm run dev`.
4. The Dearly writing desk (`/dashboard`) provides the editor. A standalone Sanity Studio is included in [`studio/`](studio/). Copy `studio/.env.example` to `studio/.env` and enter your new project's ID and dataset name. Run `cd studio && pnpm install && pnpm dev` to view it locally. Run `pnpm exec sanity login` followed by `pnpm deploy` from that folder to host the Studio at a `sanity.studio` URL. Set `VITE_SANITY_STUDIO_URL` on Dearly's Vercel project to that URL and redeploy. Your portfolio Studio remains untouched. In Studio, open **Reusable music** to upload an MP3 once; it then becomes a selectable option in every Dearly letter. A letter can always be saved with **No music**.
5. If you insist on one Studio URL for both projects, Sanity supports multiple workspaces with different project IDs. That requires editing your portfolio Studio configuration and deploying it; see [Sanity's workspaces guide](https://www.sanity.io/docs/studio/workspaces). Each workspace needs a unique `name` and `basePath`.
6. In [Sanity Manage CORS settings](https://www.sanity.io/manage), allow the Studio origin if needed. The Dearly recipient site does not call Sanity directly.

**Privacy gate:** The API checks the dataset's ACL mode before serving or saving content, as well as the explicit environment flag. The website token is server side only. If the private dataset cannot be verified, the API refuses requests. For any sensitive media, use a dedicated private media service instead of Sanity assets.

## GitHub and Vercel

From this folder:

```bash
git init
git add .
git commit -m "Build Dearly apology website"
```

Create a new GitHub repository called `dearly`, then add its remote and push. Import that repository in Vercel. Vercel detects Vite; `vercel.json` configures the `dist` output, SPA routes, and `/api` Function. Set all server variables from `.env.example` in Vercel, plus `VITE_SANITY_STUDIO_URL`. Set `APP_ORIGIN` to the **exact** production URL, without a trailing slash, such as `https://dearly.example.com`. Deploy, then open `/api/status`: it should report `configured: true` without exposing secrets. Open `/dashboard`, log in, and create a small draft first. For Vercel preview deployments on a different origin, set the preview environment's `APP_ORIGIN` to that origin or use the production deployment for editing.

Visit `https://YOUR-DEARLY-DOMAIN/api/status` (singular **api**, not **apis**). The response lists names of any missing environment variables without exposing their values. The Vercel Function is bundled into `api/index.mjs` during `npm run build` and committed for deployment. If the first deploy's API returns a 503 after all variables are present, verify the dataset is private, the token can list datasets, and the token can read and write documents and assets. Vercel Function and payload limits apply to photo and MP3 uploads; the app limits direct uploads to 2.5 MB and resizes photographs first. Larger MP3 files can be added in Sanity Studio.

## Project map

- `src/components/` — landing, editor, dashboard, recipient scenes, and logo.
- `src/lib/model.ts` — letter fields, validation, sample content, and theme choices.
- `server/handler.ts` and `api/index.mjs` — same API for local Vite and Vercel.
- `sanity/dearly-schema.ts` — schemas to register with your existing Studio.
- `studio/` — standalone Sanity Studio for a separate project.
- `public/favicon.svg` and `public/memories/` — brand mark and original example art.

## A few practical notes

Keep `.env.local` out of Git. Sanity assets have permanent, hard to guess URLs; deleting a letter does not remove already uploaded asset files or cached copies. Recipients can forward a link, so share only what you are comfortable letting link holders read. The recipient response form is rate limited and stores replies in the private dataset. Browser autoplay rules mean music starts only after the envelope tap. Copy you own or have permission to share into the project; the starter content here is original.
