/* ==========================================================================
   Upload project images to Supabase — run with:  npm run images
   (or for one project only:                     npm run images -- eventry)

   Put your images in  project-images/<project-slug>/  like this:
     cover.jpg      → the main image: cards, home reel, services carousel,
                      projects list, print stacks… (required — or the first
                      screen is used)
     hero.jpg       → optional: the big image at the top of the project page
                      (falls back to cover)
     01.jpg 02.png… → the screens, in name order: project page gallery
                      and the case study steps (01 = step 1, 02 = step 2…)
     captions.txt   → optional, one line per screen:   01.jpg: Home screen
     project.txt    → only for a NEW project (no row in Supabase yet): the
                      row is created from it. One "field: value" per line:
                        title: Port Said
                        category: Branding & Identity
                        type: Branding
                        year: 2025
                      (any other projects column works too; tags/tools take
                      a comma list). Without it, unknown folders are skipped.

   The script uploads everything to the "projects" bucket and writes the
   paths into the project's row, so the website shows them straight away.
   Needs SUPABASE_SECRET_KEY in .env (never in the website code — see README
   in project-images/). Re-running is safe: files are replaced, the gallery is
   rebuilt from what's in the folder.
   ========================================================================== */
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const URL_ = process.env.VITE_SUPABASE_URL;
const KEY = process.env.SUPABASE_SECRET_KEY;
const BUCKET = 'projects';
const ROOT = path.resolve('project-images');
const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', avif: 'image/avif', gif: 'image/gif', mp4: 'video/mp4', webm: 'video/webm' };
const BIG = 2.5 * 1024 * 1024;

if (!URL_ || !KEY) {
  console.error('\n✖ Missing keys. Add this line to your .env file (Supabase → Project Settings → API Keys → Secret key):\n  SUPABASE_SECRET_KEY=sb_secret_...\n');
  process.exit(1);
}
if (!fs.existsSync(ROOT)) {
  console.error(`\n✖ Folder not found: ${ROOT}\n`);
  process.exit(1);
}

const sb = createClient(URL_, KEY, { auth: { persistSession: false } });
const only = process.argv[2];
const ext = (f) => path.extname(f).slice(1).toLowerCase();
const clean = (f) => f.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9._-]/g, '');
const byName = (a, b) => a.localeCompare(b, undefined, { numeric: true });

/* Gallery layout: 1st screen full width, then pairs side by side; an odd one
   at the end goes full width. */
function sizeFor(i, total) {
  if (i === 0) return 'full';
  const posInPairs = i - 1;
  const isLastAlone = posInPairs === total - 2 && (total - 1) % 2 === 1;
  return isLastAlone ? 'full' : 'half';
}

/* project.txt → a new projects row */
const LISTS = ['tags', 'tools', 'platforms', 'process_words'];
function readProjectFile(dir, slug) {
  const file = path.join(dir, 'project.txt');
  if (!fs.existsSync(file)) return null;
  const row = { slug, published: true, status: 'published' };
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i < 1) continue;
    const k = line.slice(0, i).trim().toLowerCase().replace(/\s+/g, '_');
    const v = line.slice(i + 1).trim();
    if (!v) continue;
    if (LISTS.includes(k)) row[k] = v.split(',').map((x) => x.trim()).filter(Boolean);
    else if (k === 'year' || k === 'sort_order') row[k] = Number(v) || null;
    else if (k === 'published') row[k] = !/^(no|false|0)$/i.test(v);
    else row[k] = v;
  }
  if (!row.title) row.title = slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return row;
}

function readCaptions(dir) {
  const file = path.join(dir, 'captions.txt');
  const map = {};
  if (!fs.existsSync(file)) return map;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i > 0) map[clean(line.slice(0, i).trim())] = line.slice(i + 1).trim() || null;
  }
  return map;
}

const slugs = fs.readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && (!only || d.name === only))
  .map((d) => d.name)
  .sort(byName);

let done = 0;
for (const slug of slugs) {
  const dir = path.join(ROOT, slug);
  const files = fs.readdirSync(dir).filter((f) => TYPES[ext(f)]).sort(byName);
  if (!files.length) continue;

  let { data: row, error: findErr } = await sb.from('projects').select('slug, cover_image').eq('slug', slug).maybeSingle();
  if (findErr) { console.error(`✖ ${slug}: ${findErr.message}`); continue; }
  if (!row) {
    const fresh = readProjectFile(dir, slug);
    if (!fresh) { console.warn(`⚠ ${slug}: no project with this slug in Supabase (add a project.txt to create it) — folder skipped`); continue; }
    const { data: admin } = await sb.from('admin').select('admin_id').limit(1).maybeSingle();
    if (admin) fresh.admin_id = admin.admin_id;
    const { error: insErr } = await sb.from('projects').insert(fresh);
    if (insErr) { console.error(`✖ ${slug}: couldn't create the project: ${insErr.message}`); continue; }
    console.log(`+ ${slug}: new project "${fresh.title}" created`);
    row = { slug, cover_image: null };
  }

  const captions = readCaptions(dir);
  const uploaded = {};
  for (const f of files) {
    const full = path.join(dir, f);
    const size = fs.statSync(full).size;
    if (size > BIG) console.warn(`  ⚠ ${slug}/${f} is ${(size / 1048576).toFixed(1)} MB — consider compressing it (pages load faster under ~1 MB)`);
    const key = `${slug}/${clean(f)}`;
    const { error } = await sb.storage.from(BUCKET).upload(key, fs.readFileSync(full), { upsert: true, contentType: TYPES[ext(f)], cacheControl: '3600' });
    if (error) { console.error(`  ✖ ${key}: ${error.message}`); continue; }
    uploaded[clean(f)] = key;
  }

  const names = Object.keys(uploaded);
  const base = (n) => n.replace(/\.[^.]+$/, '');
  const cover = names.find((n) => base(n) === 'cover');
  const hero = names.find((n) => base(n) === 'hero' && TYPES[ext(n)].startsWith('image'));
  const heroVideo = names.find((n) => base(n) === 'hero' && TYPES[ext(n)].startsWith('video'));
  const screens = names.filter((n) => !['cover', 'hero'].includes(base(n)) && TYPES[ext(n)].startsWith('image')).sort(byName);

  const gallery = screens.map((n, i) => ({ image: uploaded[n], caption: captions[n] ?? null, size: sizeFor(i, screens.length) }));
  const update = {
    /* no cover.* in the folder → keep the current cover (or use the first screen) */
    cover_image: uploaded[cover] || row.cover_image || (screens[0] ? uploaded[screens[0]] : null),
    hero_image: hero ? uploaded[hero] : null,
    hero_video: heroVideo ? uploaded[heroVideo] : null,
    gallery,
  };
  const { error: upErr } = await sb.from('projects').update(update).eq('slug', slug);
  if (upErr) { console.error(`✖ ${slug}: ${upErr.message}`); continue; }
  done += 1;
  console.log(`✔ ${slug}: cover${hero ? ' + hero' : ''}${heroVideo ? ' + hero video' : ''} + ${gallery.length} screen${gallery.length === 1 ? '' : 's'}`);
}

console.log(done ? `\nDone — ${done} project${done === 1 ? '' : 's'} updated. Refresh the website.\n` : '\nNothing uploaded — put images in project-images/<slug>/ first.\n');
