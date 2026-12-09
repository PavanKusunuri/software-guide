import { SEC1 } from './content1.js';
import { SEC2 } from './content2.js';

export const SEC_CATS = {
  web: { id: 'web', label: 'Web attacks', icon: '🕸️', color: '#ff5c7a', blurb: 'The classic ways attackers abuse web apps — and the one idea that stops most of them.' },
  crypto: { id: 'crypto', label: 'Cryptography', icon: '🔐', color: '#4cc9f0', blurb: 'Keep data private and tamper-proof in transit, at rest and in the password table.' },
  identity: { id: 'identity', label: 'Identity & access', icon: '🪪', color: '#b57bff', blurb: 'Prove who users are, keep them logged in safely, and limit what any identity can do.' },
  defense: { id: 'defense', label: 'Hardening & defence', icon: '🛡️', color: '#3ddc84', blurb: 'Layers that shrink the damage when something slips through — and find the holes first.' },
  ai: { id: 'ai', label: 'AI security', icon: '🤖', color: '#f5c542', blurb: 'The newest attack surface: language models that follow instructions hidden in data.' },
};

export const SEC_LESSONS = [...SEC1, ...SEC2].sort((a, b) => a.n - b.n);
