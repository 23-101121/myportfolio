# Adding a project

Every project on the site comes from the **`projects`** table in Supabase. One row = one project. There is no per-project code: add a row (and its images), and the project appears everywhere automatically:

- its own page at `/project/<slug>`
- the Work page stack, filter pills and fan-out images
- the Home hero collage, "A few things I've made" list and Discover marquee
- the About "Ideas → Experiences" loop
- search (Ctrl + K)
- the Previous / Next links on other project pages

> First time only: run [`supabase/projects_template.sql`](supabase/projects_template.sql) in **Supabase → SQL Editor**. It adds the columns below, the security rules and the `projects` image bucket, and seeds 5 example projects.
>
> **Until you run it**, the site uses the same 5 projects from [`src/data/localProjects.js`](src/data/localProjects.js), with placeholder images. As soon as the SQL has run, the site switches to Supabase by itself. You can then delete that file and its import in `src/lib/supabase.js`.

## Steps

1. **Pick a slug.** It goes in the URL, so use lowercase letters, numbers and dashes only, for example `real-estate-app`. It must be unique.
2. **Upload the images.** Go to **Supabase → Storage → `projects`**, create a folder named exactly like the slug, and upload into it, for example:
   ```
   projects/real-estate-app/cover.jpg
   projects/real-estate-app/hero.jpg
   projects/real-estate-app/gallery-1.jpg
   ```
3. **Add the row.** Go to **Table Editor → `projects` → Insert row** (or use SQL, see the example below). Image fields hold the path *inside* the bucket: `real-estate-app/cover.jpg`.
4. **Publish.** Set `published` to `true`. Unpublished rows are invisible to the public: the site can't read them, and their URL shows "Project not found".
5. **Refresh the site.** That's it.

To hide a project, set `published = false`. To change the order, change `sort_order`.

## Fields

| Field | Type | Required | What it does |
|---|---|---|---|
| `slug` | text, unique | **yes** | URL of the project page: `/project/<slug>`. Also the image folder name. |
| `title` | text | **yes** | Big heading everywhere. |
| `title_accent_word` | text | no | The word in the title shown in pink italic, e.g. `Dashboard`. If empty, the last word is used. |
| `published` | boolean | **yes** | `true` = visible on the site. |
| `sort_order` | integer | no (default 100) | Lower numbers come first everywhere (Home, Work, search, Next/Previous). |
| `category` | text | no | Drives the filter pills on the Work and Projects List pages, e.g. `Mobile Apps`. Projects with the same category text are grouped. |
| `tags` | text[] | no | Small pills, e.g. `{UI,Automotive}`. Also searchable. |
| `type` | text | no | e.g. `Concept`, `Mobile app`, `Website`. Shown in the facts row. |
| `year` | integer | no | e.g. `2026`. |
| `role` | text | no | e.g. `UI/UX Designer`. |
| `timeline` | text | no | e.g. `4 weeks`. |
| `tools` | text[] | no | e.g. `{Figma,"After Effects"}`. Searchable. |
| `accent_color` | text | no | `#RRGGBB`. Tints the page details (stats, tags, glow) and placeholder art. |
| `cover_image` | text | no* | Main image (cards, Work stack, collage). Path in the bucket or a full `https://` URL. |
| `hero_image` | text | no | Big image at the top of the project page (falls back to `cover_image`). |
| `hero_video` | text | no | Short looping video for the top of the page (mp4/webm). Replaces the hero image when set. |
| `overview` | text | no | Short intro paragraph ("(Overview)"). |
| `statement` | text | no | One bold sentence. Also used as the page's meta description and on cards. |
| `challenge` | text | no | "The challenge" block. |
| `solution` | text | no | "The solution" block. |
| `result` | text | no | "The result" block. |
| `stats` | jsonb | no | Key numbers: `[{"value":"<3s","label":"Average glance time"}]` |
| `gallery` | jsonb | no | Screens: `[{"image":"slug/gallery-1.jpg","caption":"Driving mode","size":"full"}]`. `size` is `full`, `half` or `third`; `caption` is optional. The first 4 also fan out on the Work page. Photo and video projects can also mark what each image is (`kind`): see below. |
| `process_words` | text[] | no | Words in the scrolling strip, e.g. `{Research,Wireframes,Prototype}`. |
| `videos` | jsonb / text[] | no | Extra videos (YouTube, Vimeo or mp4). Plain links, or objects with a title: see *Photography & video work* below. `video_url` is the main one. |
| `case_study_slug` | text | no | When set, shows "Want the whole story?" linking to `/case-study/<case_study_slug>` (the case study content lives in the `case_studies` table). |

\* Without images the site shows tinted placeholder art, so nothing looks broken while you're still uploading.

Every optional section on the project page only appears when its field has content.

## Example row (SQL)

```sql
insert into public.projects (
  admin_id, status, slug, title, title_accent_word, published, sort_order,
  category, tags, type, year, role, timeline, tools, accent_color,
  cover_image, hero_image, overview, statement, challenge, solution, result,
  stats, gallery, process_words
) values (
  (select admin_id from public.admin limit 1), 'published',
  'real-estate-app', 'Real Estate App', 'App', true, 6,
  'Mobile Apps', array['UI', 'Mobile', 'Property'], 'Mobile app', 2026, 'UI/UX Designer', '5 weeks',
  array['Figma', 'Photoshop'], '#e2457c',
  'real-estate-app/cover.jpg', 'real-estate-app/hero.jpg',
  'A calm way to browse, compare and book property viewings.',
  'Finding a home, without the noise.',
  'Listings were cluttered and hard to compare.',
  'Clean cards, side-by-side comparison and one-tap viewing requests.',
  'Users found a shortlist twice as fast in testing.',
  '[{"value":"2×","label":"Faster shortlisting"}]'::jsonb,
  '[{"image":"real-estate-app/gallery-1.jpg","caption":"Search","size":"half"},
    {"image":"real-estate-app/gallery-2.jpg","caption":"Compare","size":"half"}]'::jsonb,
  array['Research', 'Wireframes', 'Visual design']
);
```

(`admin_id` and `status` are older columns on your table and are kept for compatibility.)

## Photography & video work

Photo and video projects get their **own case-study layouts**. Photography gets a photo series and Motion & Video gets a film page, instead of the screens layout used for UI work. The layout is chosen from the project's `category`, or from the case study's `proj_type` if it has one. These pages work even **without** a `case_studies` row: as soon as the project has photos or videos, "Read the case study" appears.

### How to organise them

| You have… | Make it… | Category |
|---|---|---|
| One shoot or photo series (a theme, a place, a client) | **one project** per series, e.g. `cairo-streets`, `studio-portraits` | `Photography` |
| One film, animation or edited video | **one project** per video, e.g. `crack-autovroom` | `Motion & Video` |
| A set of small pieces (shorts, reels) | **one project** for the set, e.g. `shorts-2026`, with every video in `videos` | `Motion & Video` |

Each project then shows up as its own card in the category, in Projects and in search. Once your work is split this way, the current catch-all rows (`photography` and `videos`) can be deleted or turned into the first series.

Image folders work the same as for other projects: `projects/<slug>/…` in Storage.

### What each image is: `kind`

Add `"kind"` to a gallery item to say where it belongs in the story. Leave it out for finished work.

| `kind` | Photo case study | Film case study | Also in Gallery / project page? |
|---|---|---|---|
| `final` (default) | **The series**, in order | – | yes |
| `moodboard` | **References & mood** board | – | **no**: references may not be your photos |
| `sketch` | References & mood | Storyboard | no |
| `storyboard` | – | **The storyboard** strip (SC 01, SC 02…) | no |
| `styleframe` | – | **Style frames** | yes |
| `bts` | Behind the camera | Behind the scenes | no |

Photo extras on a gallery item:
- `"settings": "35mm · f/1.8 · 1/250s · ISO 200"`: shown under the photo.
- `"before": "<slug>/raw-03.jpg"`: the unedited shot. Every photo that has one gets a **before / after slider** in "In the edit".
- `"size": "full" | "half" | "third"`: sets the rhythm of the series. Try a full photo, then two halves, then three thirds.

```json
[
  {"image":"cairo-streets/01.jpg","caption":"Morning, Khan el-Khalili","size":"full","settings":"35mm · f/2 · 1/500s"},
  {"image":"cairo-streets/02.jpg","size":"half","before":"cairo-streets/02-raw.jpg"},
  {"image":"cairo-streets/03.jpg","size":"half"},
  {"image":"cairo-streets/ref-1.jpg","kind":"moodboard","caption":"Light I wanted"}
]
```

### Videos

`video_url` is the main film, shown first and large. Everything in `videos` appears under **More cuts**. Each entry can be a plain link, or an object with a title:

```json
[
  {"url":"https://youtu.be/xxxx","title":"Director's cut"},
  {"url":"https://www.youtube.com/shorts/xxxx","title":"Teaser","kind":"short","note":"Cut for Instagram"}
]
```

YouTube Shorts links (and `"kind":"short"`) are shown as tall 9:16 frames.

### The written part: `case_studies` row (optional but recommended)

| Column | Photo series | Film |
|---|---|---|
| `proj_type` | `Photography` | `Motion` |
| `problem_statement` | Big title of the case study | same |
| `brief` | The brief / theme | same |
| `challenges` | **The idea** quote | **The idea** quote |
| `sections` | **The plan**: shot list, light, locations | **In production**: an edit timeline, one clip per stage (e.g. Concept → Rough cut → Animation → Sound & export) |
| `solution` | The key decision | same |
| `video_url` | – | Overrides the main film |

Each section is `{"order":1,"title":"Shot list","body":"…","image":"<slug>/plan-1.jpg"}`. The `image` is optional.

```sql
insert into public.case_studies (proj_id, proj_type, problem_statement, brief, challenges, solution, sections)
values (
  (select proj_id from public.projects where slug = 'cairo-streets'),
  'Photography',
  'Cairo before the city wakes up',
  'A personal series about…',
  'I wanted the light to do the storytelling…',
  'Shooting only in the first hour after sunrise.',
  '[{"order":1,"title":"Shot list","body":"…"},{"order":2,"title":"Light","body":"…"},{"order":3,"title":"Editing","body":"…"}]'::jsonb
);
```


## Security

- The public (anon) key can only **read** rows where `published = true`. It can't insert, edit or delete.
- Images in the `projects` bucket are public by URL. Only you can upload them, through the dashboard.
- The site only ever uses the public key. Never put the `service_role` key in the code.
