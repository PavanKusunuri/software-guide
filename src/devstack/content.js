import { PY } from './py.js';
import { PY2 } from './py2.js';
import { DJ } from './django.js';
import { DJ2 } from './django2.js';
import { FA } from './fastapi.js';
import { FA2 } from './fastapi2.js';
import { FA3 } from './fastapi3.js';
import { DOCKER, CICD } from './infra.js';
import { DRF, TESTING, API, GQL } from './api.js';
import { API_LAB_LESSONS } from './apiLabs.js';

export const DEV_CATS = {
  python: { id: 'python', label: 'Python core', icon: '🐍', color: '#4cc9f0', blurb: 'Generators, decorators, the GIL, asyncio, references and copying, data structures, context managers, classes, exceptions and memory.' },
  django: { id: 'django', label: 'Django', icon: '🎸', color: '#3ddc84', blurb: 'Models, ORM performance and query tools, transactions, middleware, auth and CSRF, signals, caching, views, migrations, Celery and deployment settings.' },
  fastapi: { id: 'fastapi', label: 'FastAPI', icon: '⚡', color: '#b57bff', blurb: 'From first endpoint to production: parameters, Pydantic, errors, dependency injection, settings, auth, async and sync databases, OpenAPI, testing, background jobs, caching, observability and deployment.' },
  docker: { id: 'docker', label: 'Docker', icon: '🐳', color: '#f5c542', blurb: 'Layers and caching, small secure images, Compose networking and volumes.' },
  drf: { id: 'drf', label: 'Django REST Framework', icon: '🧰', color: '#2ec4b6', blurb: 'Serializers, viewsets, permissions, throttling and pagination.' },
  testing: { id: 'testing', label: 'Testing with pytest', icon: '🧪', color: '#ff9f1c', blurb: 'Fixtures, mocking, and a test strategy that stays fast and trustworthy.' },
  api: { id: 'api', label: 'REST API design', icon: '🧭', color: '#e07bff', blurb: 'Resources, status codes, errors, idempotency, caching, pagination, rate limiting, retries, auth, webhooks, CORS and a design drill, with live labs.' },
  graphql: { id: 'graphql', label: 'GraphQL', icon: '🕸️', color: '#e535ab', blurb: 'Schema design and resolvers, REST trade-offs, DataLoader, query security and the Apollo client cache.' },
  cicd: { id: 'cicd', label: 'CI/CD', icon: '🔁', color: '#ff7a59', blurb: 'Pipelines, deployment strategies, migrations and secrets in the release flow.' },
};

export const DEV_LESSONS = [...PY, ...PY2, ...DJ, ...DJ2, ...FA, ...FA2, ...FA3, ...DOCKER, ...CICD, ...DRF, ...TESTING, ...API, ...API_LAB_LESSONS, ...GQL].sort((a, b) => a.n - b.n);

/* Each category is its own section (own URL, own menu entry). cat id -> section id. */
export const DEV_EP = { python: 'python', django: 'django', drf: 'drf', fastapi: 'fastapi', testing: 'pytest', api: 'restapi', graphql: 'graphql', docker: 'docker', cicd: 'cicd' };
export const DEV_ORDER = ['python', 'django', 'drf', 'fastapi', 'testing', 'api', 'graphql', 'docker', 'cicd'];
export const lessonsOf = (cat) => DEV_LESSONS.filter((l) => l.cat === cat);
