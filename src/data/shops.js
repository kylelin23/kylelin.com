// The shops in the city. Each one opens a card with its content.
export const shops = [
  {
    id: 'about',
    name: 'About Me',
    color: '#ff8a65',
    height: 2.5,
    photo: '/headshot.jpg',
    description:
      'Computer Science student at Cal Poly SLO with hands-on experience building and deploying production full-stack applications, cloud-based systems, and AI-powered solutions using React, TypeScript, Python, and AWS.',
    education: {
      school: 'Cal Poly San Luis Obispo',
      degree: 'B.S. Computer Science',
      dates: 'Expected May 2027',
      logo: '/calpoly-logo.png',
    },
    certifications: [{ name: 'AWS Certified Cloud Practitioner', logo: '/aws-logo.png' }],
    skills: [
      {
        group: 'Languages',
        items: ['JavaScript', 'TypeScript', 'Python', 'Java', 'C', 'SQL', 'HTML/CSS'],
      },
      {
        group: 'Frameworks',
        items: ['React', 'React Native', 'Next.js', 'Node.js', 'Express.js', 'Flask', 'Pytest', 'NumPy', 'Pandas', 'Vite', 'Tailwind CSS'],
      },
      {
        group: 'Cloud & DevOps',
        items: ['AWS (EC2, S3, DynamoDB, Lambda, SQS)', 'Docker', 'Git/GitHub', 'Vercel', 'Postman', 'Claude Code'],
      },
      {
        group: 'Databases & Infrastructure',
        items: ['Redis', 'Apache Kafka', 'PostgreSQL', 'MongoDB', 'Firebase', 'Supabase', 'MySQL', 'Prisma'],
      },
    ],
  },
  {
    id: 'projects',
    name: 'Projects',
    color: '#4fc3f7',
    height: 2.2,
    items: [
      {
        title: 'Karaoke Expert',
        image: '/karaoke-expert.jpg',
        kind: 'Full-Stack Website',
        description:
          'A web app that separates vocals from instrumentals in uploaded songs using AI models, with Redis caching, MinIO storage for large audio files, and Apache Kafka for asynchronous song processing.',
        tech: ['React', 'Vite', 'Python', 'Flask', 'MongoDB', 'MinIO', 'Redis', 'Kafka', 'Docker'],
        links: [
          { label: 'GitHub', href: 'https://github.com/Cwong23/KaraokeExpert' },
          { label: 'Architecture', href: 'https://docs.google.com/presentation/d/1KO0570WPGSnzla6b_PwaedlUzIhYgsaeLl5VkdU32Bw/edit?usp=sharing' },
          { label: 'Video Demo', href: 'https://www.youtube.com/watch?v=uObz_yTW-fg' },
        ],
      },
      {
        title: 'Choreo Lab',
        image: '/choreo-lab.jpg',
        kind: 'Full-Stack Website',
        description:
          'A dance-learning app that adds 8-counts to uploaded videos using AI, reducing learning time by 30%. CPU-heavy work runs on an AWS SQS/Lambda pipeline for better throughput and fault tolerance.',
        tech: ['AWS', 'React', 'Flask', 'Python', 'Redis', 'Docker'],
        links: [
          { label: 'GitHub', href: 'https://github.com/kylelin23/choreo-lab' },
          { label: 'Website', href: 'http://18.237.24.57:5173/' },
        ],
      },
      {
        title: 'CatWise',
        image: '/catwise.jpg',
        kind: 'iOS App',
        description:
          'A cat adoption app published on the App Store with 175+ organic downloads. Personalized content across 20+ screens, plus a live map of nearby cat shelters using the Google Maps API.',
        tech: ['React Native', 'TypeScript', 'Express.js', 'Supabase'],
        links: [
          { label: 'GitHub', href: 'https://github.com/kylelin23/catAdoptionApp' },
          { label: 'App Store', href: 'https://apps.apple.com/us/app/catwise/id6772019033' },
        ],
      },
    ],
  },
  {
    id: 'experience',
    name: 'Experience',
    color: '#aed581',
    height: 2.8,
    items: [
      {
        role: 'Software Engineer Intern',
        org: 'Spread Goodness',
        logo: '/spreadgoodness-logo.png',
        dates: 'June 2026 – Present',
        description:
          'Building and shipping production full-stack features for 1000+ users, including a journaling feature for student reflection. Containerized the app with Docker, cutting setup time by 80%.',
        tech: ['React', 'Vite', 'JavaScript', 'Firebase', 'Docker', 'Tailwind CSS'],
        link: { label: 'Demo', href: 'https://sgc.spreadgoodness.love/demo' },
      },
      {
        role: 'Software Engineer',
        org: 'Hack4Impact at Cal Poly SLO',
        // Wide photo: shown as a banner on its own line instead of beside the title
        logo: '/paso-food-coop-logo.jpg',
        logoWide: true,
        dates: 'Sept 2025 – June 2026',
        description:
          'Built a full-stack website for the 400-member Paso Food Co-op, improving staff productivity by 70%, with 10+ REST APIs for authentication, messaging and event scheduling.',
        tech: ['React', 'TypeScript', 'Next.js', 'Prisma', 'MySQL'],
        link: { label: 'Demo', href: 'https://prfc-connect.vercel.app/dev/mock-portal' },
      },
      {
        role: 'Lead Software Engineer',
        org: 'Neighborhood House Association',
        logo: '/nha-logo.png',
        dates: 'July 2025 – Sept 2025',
        description:
          'Led a team of 4 to build a website used by 10+ educators, bringing 6+ external sources into one place. Mentored junior developers and ran weekly meetings and code reviews.',
        tech: ['React', 'JavaScript'],
      },
    ],
  },
  {
    id: 'contact',
    name: 'Contact',
    color: '#ba68c8',
    height: 2.2,
    photo: '/headshot.jpg',
    links: [
      { label: 'Email', href: 'mailto:linkyle0924@gmail.com', text: 'linkyle0924@gmail.com' },
      { label: 'LinkedIn', icon: '/linkedin-logo.png', href: 'https://www.linkedin.com/in/kyle-lin-584235295/', text: 'kyle-lin' },
      { label: 'GitHub', icon: '/github-logo.png', href: 'https://github.com/kylelin23', text: 'kylelin23' },
      { label: 'Location', text: 'San Jose, CA' },
    ],
  },
  {
    // The city's entrance gate. No content yet: its panel shows a "coming soon" note
    id: 'home',
    name: 'Home',
    kind: 'gate',
    color: '#ffb74d',
    height: 4.6,
  },
]
