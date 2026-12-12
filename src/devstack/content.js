import { PY } from './py.js';
import { DJ } from './django.js';
import { FA } from './fastapi.js';
import { DOCKER, CICD } from './infra.js';

export const DEV_CATS = {
  python: { id: 'python', label: 'Python core', icon: '🐍', color: '#4cc9f0', blurb: 'Generators, decorators, the GIL, asyncio and the classic traps.' },
  django: { id: 'django', label: 'Django', icon: '🎸', color: '#3ddc84', blurb: 'ORM performance, transactions, request flow, safe migrations and Celery.' },
  fastapi: { id: 'fastapi', label: 'FastAPI', icon: '⚡', color: '#b57bff', blurb: 'Async vs sync, dependency injection, Pydantic and running it in production.' },
  docker: { id: 'docker', label: 'Docker', icon: '🐳', color: '#f5c542', blurb: 'Layers and caching, small secure images, Compose networking and volumes.' },
  cicd: { id: 'cicd', label: 'CI/CD', icon: '🔁', color: '#ff7a59', blurb: 'Pipelines, deployment strategies, migrations and secrets in the release flow.' },
};

export const DEV_LESSONS = [...PY, ...DJ, ...FA, ...DOCKER, ...CICD].sort((a, b) => a.n - b.n);
