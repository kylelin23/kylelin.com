// Dance videos, shown when you click the TV inside the house.
// Same shape as climbs.js: one entry per day (newest show first), each video
// with its own title. An optional `place` shows as the day's heading.
// Files live in public/dances/.
export const dances = [
  {
    date: '2026-12-04',
    media: [{ video: '/dances/2026-12-04-1.mp4', title: 'Illuminate Casting: Super' }],
  },
  {
    date: '2026-04-25',
    media: [{ video: '/dances/2026-04-25-1.mp4', title: 'Lanternfest: Rodeo' }],
  },
  {
    date: '2026-02-21',
    media: [
      { video: '/dances/2026-02-21-1.mp4', title: 'Illuminate: S Class' },
      { video: '/dances/2026-02-21-2.mp4', title: 'Illuminate: Drunk Dazed' },
    ],
  },
  {
    date: '2025-10-18',
    media: [{ video: '/dances/2025-10-18-1.mp4', title: "Culturefest: Killin' It Girl" }],
  },
]
