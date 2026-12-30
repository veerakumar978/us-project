import type { RoleCode } from '../access/roles.js';

export interface DemoPerson {
  id: string;
  email: string;
  displayName: string;
  headline: string;
  summary: string;
  city: string;
  state: string;
  roles: RoleCode[];
  skills: string[];
  interests: string[];
}

const id = (number: number) => `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`;

/** Invented people from the Phase 1 plan. The example.com addresses cannot receive email. */
export const DEMO_PEOPLE: DemoPerson[] = [
  {
    id: id(1),
    email: 'maya.torres@example.com',
    displayName: 'Maya Torres',
    headline: 'UX designer for small teams',
    summary: 'I plan and design clear websites and apps. Fictional demo profile.',
    city: 'Austin',
    state: 'TX',
    roles: ['FREELANCER'],
    skills: ['UX design', 'UX research', 'Prototyping', 'Graphic design'],
    interests: ['Design', 'Freelancing', 'Startups'],
  },
  {
    id: id(2),
    email: 'daniel.brooks@example.com',
    displayName: 'Daniel Brooks',
    headline: 'Owner of a neighborhood bakery',
    summary: 'I run a small business and hire people for short projects. Fictional demo profile.',
    city: 'Columbus',
    state: 'OH',
    roles: ['CLIENT'],
    skills: ['Operations', 'Customer service', 'Bookkeeping'],
    interests: ['Small business', 'Community projects', 'Marketing'],
  },
  {
    id: id(3),
    email: 'priya.nair@example.com',
    displayName: 'Priya Nair',
    headline: 'Moving from teaching to data analysis',
    summary: 'I am learning data skills and looking for a first role. Fictional demo profile.',
    city: 'Raleigh',
    state: 'NC',
    roles: ['LEARNER'],
    skills: ['Teaching', 'Excel', 'SQL', 'Data analysis'],
    interests: ['Career change', 'Education', 'Technology'],
  },
  {
    id: id(4),
    email: 'karen.whitfield@example.com',
    displayName: 'Karen Whitfield',
    headline: 'Recruiter at Northlake Systems (fictional company)',
    summary: 'I hire for technology and support teams. Fictional demo profile.',
    city: 'Minneapolis',
    state: 'MN',
    roles: ['RECRUITER'],
    skills: ['Recruiting', 'Interviewing', 'Human resources'],
    interests: ['Mentoring', 'Technology', 'Remote work'],
  },
  {
    id: id(5),
    email: 'sam.okafor@example.com',
    displayName: 'Sam Okafor',
    headline: 'Consultant who also hires specialists',
    summary: 'I take on projects and bring in others when needed. Fictional demo profile.',
    city: 'Denver',
    state: 'CO',
    roles: ['FREELANCER', 'CLIENT'],
    skills: ['Project management', 'Business analysis', 'Negotiation'],
    interests: ['Entrepreneurship', 'Networking', 'Freelancing'],
  },
  {
    id: id(6),
    email: 'alex.chen.admin@example.com',
    displayName: 'Alex Chen',
    headline: 'Platform Operations Administrator (Demo)',
    summary:
      'Demo-only administrator account for testing verification, moderation and audit workflows.',
    city: 'Seattle',
    state: 'WA',
    roles: ['ADMINISTRATOR'],
    skills: ['Cybersecurity', 'Operations', 'Project management'],
    interests: ['Technology', 'Leadership'],
  },
  {
    id: id(7),
    email: 'meera.rao.instructor@example.com',
    displayName: 'Meera Rao',
    headline: 'Senior Web Engineering Instructor (Demo)',
    summary: 'Demo instructor account for testing U LEARN Creator Studio and course publishing.',
    city: 'San Jose',
    state: 'CA',
    roles: ['INSTRUCTOR'],
    skills: ['React', 'TypeScript', 'PostgreSQL', 'Teaching'],
    interests: ['Education', 'Technology'],
  },
  {
    id: id(8),
    email: 'david.kim.mentor@example.com',
    displayName: 'David Kim',
    headline: 'Software Architecture Mentor (Demo)',
    summary: 'Demo mentor account reserved for U LEARN mentorship workflows.',
    city: 'Chicago',
    state: 'IL',
    roles: ['MENTOR'],
    skills: ['System design', 'Leadership', 'Communication'],
    interests: ['Mentoring', 'Technology'],
  },
  {
    id: id(9),
    email: 'sarah.patel.org@example.com',
    displayName: 'Sarah Patel',
    headline: 'Academic Program Director (Demo)',
    summary: 'Demo organisation admin account reserved for U LEARN institutional management.',
    city: 'Boston',
    state: 'MA',
    roles: ['ORG_ADMIN'],
    skills: ['Operations', 'Project management', 'Teaching'],
    interests: ['Education', 'Leadership'],
  },
];
