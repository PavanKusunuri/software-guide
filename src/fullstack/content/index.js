import { ORM } from './orm.js';
import { TESTING } from './testing.js';
import { DEPLOY } from './deploy.js';

export const FS_CATS = {
  orm: { id: 'orm', label: 'ORM & data access', icon: '🧬', color: '#4cc9f0', blurb: 'Talk to the database from your code without slow pages, lost updates or surprise schema changes.' },
  testing: { id: 'testing', label: 'Testing', icon: '🧪', color: '#3ddc84', blurb: 'Unit, integration, component and end-to-end tests, and how to know they are worth having.' },
  deploy: { id: 'deploy', label: 'Deployment', icon: '🚀', color: '#ff9f43', blurb: 'Get code from your laptop to users: containers, pipelines, configuration and safe database changes.' },
};

export const FS_LESSONS = [...ORM, ...TESTING, ...DEPLOY];
