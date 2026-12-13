# Project images

One folder per project (the folder name = the project's slug). Put images in,
then run in the terminal:

    npm run images              (all projects)
    npm run images -- eventry   (just one project)

They upload to Supabase and appear on the website straight away.

## What to put in each folder

| File | Where it shows |
|---|---|
| `cover.jpg` | Main image: project cards, home reel, services carousel, projects list, print stacks |
| `hero.jpg` *(optional)* | Big image at the top of the project page (otherwise the cover is used) |
| `hero.mp4` *(optional)* | A looping video instead of the top image |
| `01.jpg`, `02.jpg`, `03.jpg`… | The screens, in this order: project page gallery, case study steps (01 = step 1, 02 = step 2…) and the case study "key decision" images (01–03) |
| `captions.txt` *(optional)* | One caption per screen, like `01.jpg: Home screen` |

- Any of .jpg .png .webp .avif works. Keep each image under ~1 MB
  (about 2000 px wide is plenty) so the site stays fast.
- Add as many screens as you like; the first is full width, the rest
  sit two side by side.
- Running it again replaces the images and rebuilds the gallery from the
  folder, so to remove a screen just delete it here and run again.

## One-time setup: the secret key

The script needs your Supabase **secret** key (it can write; the website only
ever uses the public key):

1. Supabase → Project Settings → API Keys → copy the **Secret key**
   (`sb_secret_...`).
2. Add this line to the `.env` file in the project folder:

       SUPABASE_SECRET_KEY=sb_secret_...

`.env` is never uploaded to GitHub and this key never goes into the website.
Don't share it or paste it anywhere else.

These image folders aren't uploaded to GitHub either (they're big) — the
images live in Supabase Storage.
