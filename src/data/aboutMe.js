/* ==========================================================================
   About page content — EDIT EVERYTHING HERE.

   PHOTOS: put your photo in src/assets/about/me/, import it below, and set
   `src` on the slot. A slot with `src: null` shows a quiet placeholder with
   its label, so you can see where each photo goes.
   Only facts you gave are written here — change any wording you like.
   ========================================================================== */
import portraitCamera from '../assets/about/me/portrait-camera.jpg';
import cafeLaptop from '../assets/about/me/cafe-laptop.jpg';
import boatStairs from '../assets/about/me/boat-stairs.jpg';
import captainHat from '../assets/about/me/captain-hat.jpg';
import dandelions from '../assets/about/me/dandelions-polaroid.png';
import soccer from '../assets/about/me/volunteering-soccer.jpg';
import soccerTeam from '../assets/about/me/soccer-team.jpg';
import uniSelfie from '../assets/about/me/uni-friends-selfie.jpg';
import uniPile from '../assets/about/me/uni-friends-pile.jpg';
import travelRiver from '../assets/about/me/travel-river.jpg';
import travelSnow from '../assets/about/me/travel-snow.jpg';
import usGroup from '../assets/about/me/us-group-trip.jpg';

/* camera roll photos */
import rollCafeDog from '../assets/about/me/roll/cafe-dog.jpg';
import rollNightHug from '../assets/about/me/roll/night-out-hug.jpg';
import rollSeniors from '../assets/about/me/roll/seniors-first-day.jpg';
import rollCandles from '../assets/about/me/roll/birthday-candles.jpg';
import rollFamily from '../assets/about/me/roll/family-birthday.jpg';
import rollOldCairo from '../assets/about/me/roll/old-cairo-friends.jpg';
import rollSunroof from '../assets/about/me/roll/desert-sunroof.jpg';
import rollDesertSelfie from '../assets/about/me/roll/desert-selfie.jpg';
import rollGallery from '../assets/about/me/roll/gallery-night.jpg';
import rollPyramids from '../assets/about/me/roll/pyramids-sunset.jpg';
import rollMango from '../assets/about/me/roll/mango-juice-night.jpg';
import rollHorror from '../assets/about/me/roll/horror-night.jpg';

/* 01 — The person behind the screen */
export const INTRO = {
  eyebrow: 'The person behind the screen',
  headline: { before: 'So, who am I when I’m', accent: 'not designing?' },
  lead: 'I’m curious about almost everything. I notice the small things, document random moments, love exploring new places and I’m always up for trying something different.',
  note: 'This page isn’t my CV. Think of it as a few pages from my diary.',
  photos: [
    { src: portraitCamera, alt: 'Ganna taking a photo at the harbour', caption: 'Behind the camera' },
    { src: cafeLaptop, alt: 'Ganna smiling at a café with her laptop', caption: 'Off the clock' },
  ],
};

/* 02 — The places that made me (chapters, not a timeline). `word` = the big outlined word behind each chapter */
export const CHAPTERS = [
  {
    tag: 'AFS · United States',
    word: 'USA',
    title: 'A year on the other side of the world',
    text: 'My AFS student exchange year in the United States. A different culture, a different lifestyle, and people from backgrounds I’d never met before. It’s where I learned independence and how to adapt to somewhere completely new.',
    photos: [
      { src: boatStairs, alt: 'Ganna on the stairs of a riverboat' },
      { src: captainHat, alt: 'Ganna wearing a captain’s hat' },
    ],
  },
  {
    tag: 'Home · Egypt',
    word: 'Egypt',
    title: 'Back home, still exploring',
    text: 'My life and experiences in Egypt: university, the memories, and the friendships that come with it.',
    photos: [
      { src: uniSelfie, alt: 'A group selfie with my university friends on a lab screen' },
      { src: uniPile, alt: 'My university friends and me piled up on the studio floor' },
    ],
  },
  {
    tag: 'Volunteering',
    word: 'Volunteering',
    title: 'Giving my time',
    text: 'Coaching kids’ soccer, helping organize a children’s show and joining a lake cleanup. Small things that taught me how much showing up for a community matters.',
    photos: [
      { src: soccer, alt: 'Ganna with the kids’ soccer team she volunteered to coach' },
      { src: soccerTeam, alt: 'Taking a selfie with the soccer team' },
    ],
  },
  {
    tag: 'Elsewhere',
    word: 'Elsewhere',
    title: 'And everything in between',
    text: 'Other trips, experiences and the moments I keep coming back to.',
    photos: [
      { src: travelSnow, alt: 'Ganna on a snowy hilltop' },
      { src: dandelions, alt: 'Ganna laughing in a field of dandelions' },
    ],
  },
];

/* 03 — Things I love */
export const LOVES = [
  'Taking pictures of literally everything',
  'Recording random videos and little moments',
  'Road trips and car rides',
  'Discovering new places',
  'Music and concerts',
  'Fashion and visual aesthetics',
  'Exploring art and creative ideas',
  'Collecting memories',
];

/* Me, in motion — the video section (after "Things I love").
   YouTube: put the video ID in `youtube` (the part after watch?v= in the link).
   Or use your own file instead: set `youtube: null` and save the video as
   public/media/me-in-motion.mp4 (H.264, under ~15 MB).
   `portrait: true` for a vertical phone video, `false` for a horizontal one. */
export const VIDEO = {
  youtube: 'x00Jos_5Lfg',
  src: '/media/me-in-motion.mp4',
  poster: 'https://i.ytimg.com/vi/x00Jos_5Lfg/maxresdefault.jpg',
  portrait: false,
  title: { left: 'Me, in', right: 'motion' },
  caption: 'A few minutes of me doing the things I love.',
};

/* 04 — My camera roll. `size`: 'wide' | 'tall' | 'big' | undefined (square) */
export const CAMERA_ROLL = [
  { src: portraitCamera, alt: 'Behind the camera at the harbour' },
  { src: rollPyramids, alt: 'With my friends at sunset by the pyramids' },
  { src: rollSunroof, alt: 'Out of the sunroof in the desert' },
  { src: rollSeniors, alt: 'Seniors’ first day with my friends' },
  { src: rollCafeDog, alt: 'Saying hi to a Dalmatian at a café' },
  { src: rollMango, alt: 'Mango juice run with friends' },
  { src: rollCandles, alt: 'Blowing out birthday candles with friends' },
  { src: rollDesertSelfie, alt: 'Desert selfie in the dunes' },
  { src: rollGallery, alt: 'At an art exhibition' },
  { src: rollOldCairo, alt: 'A night out with friends in Old Cairo' },
  { src: rollHorror, alt: 'Horror night with friends' },
  { src: rollNightHug, alt: 'A cosy night out under the lanterns' },
  { src: rollFamily, alt: 'A family birthday' },
  { src: soccerTeam, alt: 'Team selfie at the soccer field' },
  { src: usGroup, alt: 'A group trip during my exchange year' },
];

/* 05 — A few things about me */
export const FACTS = [
  'I take pictures of things other people probably wouldn’t notice.',
  'My camera roll is full of random moments.',
  'I love exploring different creative worlds.',
  'I find inspiration in everyday things.',
  'I enjoy documenting life as it happens.',
  'I’m always curious about what’s next.',
];

/* 06 — Still figuring it out */
export const OUTRO = {
  headline: { before: 'There’s still so much', accent: 'to discover.' },
  text: 'I’m made up of different places, people, experiences, random memories and little things I’ve collected along the way. I’m still discovering what I love, what inspires me and who I’m becoming. And honestly, I hope that never stops.',
};
