/* ==========================================================================
   Resume content — EDIT EVERYTHING HERE.
   Anything set to null (or an empty string) is simply not shown, so fill
   in the years, links and proficiencies whenever you have them.
   ========================================================================== */

export const PERSON = {
  name: 'Ganna Fares',
  roles: ['UI/UX Designer', 'Digital Creative', 'Content Creator'],
  location: 'Cairo, Egypt',
  /* contact — fill in to show them (CV page, printed CV and the phone on the Contact page) */
  email: 'gannafares114@gmail.com',
  phone: '+20 109 875 3758',
  linkedin: 'https://www.linkedin.com/in/ganna-fares-891aa8280/',
  behance: 'https://www.behance.net/gannafares1',
  instagram: 'https://www.instagram.com/gannaa_faress/',
  /* your portfolio — also what the QR code on the CV opens. Change if you deploy elsewhere. */
  website: 'https://gannafares.com',
};

export const PROFILE = [
  'Digital Arts & Design student specializing in UI/UX, with a multidisciplinary creative background and two years of professional experience in content creation and social media page moderation.',
  'Skilled in visual communication, digital design, content development and front-end technologies. Experienced in working with brands, managing online communities, creating visual content and collaborating in different environments.',
  'A creative and adaptable individual who enjoys combining design, technology and storytelling to create meaningful digital experiences.',
];

export const EXPERIENCE = [
  {
    role: 'Content Creator & Social Media Page Moderator',
    org: 'Slack',
    note: 'Local clothing brand',
    period: '2 years', /* e.g. '2023 – Present' */
    points: [
      'Created engaging visual content for social media platforms.',
      'Contributed to content planning and creative direction for product launches and seasonal collections.',
      'Developed visual materials to communicate the brand’s identity and products.',
      'Managed social media pages and moderated comments and audience interactions.',
      'Responded to customer inquiries and maintained consistent brand communication.',
      'Supported daily social media activities and audience engagement.',
    ],
  },
  {
    role: 'Event Usher',
    org: 'Spotify Events',
    period: null,
    points: [
      'Assisted with event operations and attendee guidance.',
      'Supported event coordination and audience management.',
      'Communicated with attendees in a fast-paced live-event environment.',
    ],
  },
  {
    role: 'Bazaar & Sales',
    org: 'Localy & El Shabab Market',
    period: null,
    points: [
      'Participated in local bazaars and clothing sales.',
      'Assisted customers and presented products.',
      'Gained hands-on experience in customer interaction and product promotion.',
    ],
  },
];

export const VOLUNTEERING = [
  {
    role: 'Interview Support Volunteer',
    org: 'AFS Egypt',
    place: 'Egypt',
    period: null,
    points: [
      'Assisted with interviews for prospective international exchange students.',
      'Supported student engagement and the interview process.',
      'Gave back to the organization that gave me my own exchange year.',
    ],
  },
  {
    role: 'Volunteer Soccer Coach',
    place: 'United States',
    period: null,
    points: ['Coached and guided children during soccer activities.', 'Encouraged teamwork, participation and sportsmanship.'],
  },
  {
    role: 'Children’s Show Organizer',
    place: 'United States',
    period: null,
    points: ['Helped organize and coordinate a children’s show.', 'Supported preparation and on-ground activities for children and families.'],
  },
  {
    role: 'Lake Cleanup Volunteer',
    place: 'United States',
    period: null,
    points: ['Took part in a community environmental cleanup.', 'Helped keep the surrounding area clean and raise local awareness.'],
  },
];

export const EDUCATION = [
  {
    title: 'Bachelor’s in Digital Arts & Design',
    org: 'Egypt University of Informatics (EUI)',
    detail: 'Specialization: UI/UX Design',
    period: 'Expected 2027',
  },
  {
    title: 'AFS International Student Exchange',
    org: 'United States',
    detail: 'One-year international student exchange program',
    period: null,
  },
];

export const SKILLS = [
  {
    group: 'UI/UX & Digital Design',
    items: ['UI Design', 'UX Design', 'Wireframing & Prototyping', 'User Flows', 'Design Systems', 'Responsive Web Design', 'Visual Communication'],
  },
  {
    group: 'Development',
    items: ['HTML & CSS', 'JavaScript', 'React JS', 'Supabase (basic backend)', 'WordPress'],
  },
  {
    group: 'Content & Creative Media',
    items: ['Content Creation', 'Social Media Management', 'Page Moderation', 'Photography', 'Videography', 'Video Editing', 'Visual Storytelling'],
  },
];

/* `abbr` + `hue` draw the little app tile */
export const TOOLS = [
  { name: 'Figma', abbr: 'Fg', hue: 12 },
  { name: 'Photoshop', abbr: 'Ps', hue: 205 },
  { name: 'Illustrator', abbr: 'Ai', hue: 32 },
  { name: 'Premiere Pro', abbr: 'Pr', hue: 265 },
  { name: 'After Effects', abbr: 'Ae', hue: 250 },
  { name: 'WordPress', abbr: 'Wp', hue: 200 },
];

export const LANGUAGES = [
  { name: 'Arabic', level: null }, /* e.g. 'Native' */
  { name: 'English', level: null }, /* e.g. 'Fluent' */
];

/* shown as "Interests" pills */
export const INTERESTS = ['Photography', 'Videography', 'Digital art', 'Creative experiments', 'Cultural exchange'];

export const EXTRAS = [
  'Photography courses during school and university',
  'International cultural exchange experience',
  'Experience in events, retail and customer interaction',
  'Interest in digital art, photography, videography and creative experimentation',
];
