import { CREATIONAL } from './creational.js';
import { STRUCTURAL } from './structural.js';
import { BEHAVIORAL } from './behavioral.js';
import { MODERN } from './modern.js';
import { PYTHON } from './python.js';
import { DEEPER } from './deeper.js';

export const PCATS = {
  creational: { id: 'creational', label: 'Creational', icon: '🏭', color: '#ff7a59', blurb: 'How objects get created, so code does not depend on exactly which class or how.' },
  structural: { id: 'structural', label: 'Structural', icon: '🧩', color: '#4cc9f0', blurb: 'How objects are assembled into bigger structures while staying flexible.' },
  behavioral: { id: 'behavioral', label: 'Behavioral', icon: '🔀', color: '#3ddc84', blurb: 'How objects communicate, share work and change behaviour.' },
  modern: { id: 'modern', label: 'Modern & architectural', icon: '🏛️', color: '#b57bff', blurb: 'Patterns you meet daily in application and service code beyond the classic 23.' },
};

export const PATTERNS = [...CREATIONAL, ...STRUCTURAL, ...BEHAVIORAL, ...MODERN].map((p, i) => ({
  ...p,
  n: i + 1,
  code: { ...p.code, py: PYTHON[p.id] }, // Python twin of the JS example
  ...DEEPER[p.id], // vs / mistake / py notes
}));
export const BY_ID = Object.fromEntries(PATTERNS.map((p) => [p.id, p]));

/* Foundations: the ideas that patterns are built on */
export const PRINCIPLES = [
  { t: 'Single Responsibility', s: 'S', d: 'A class or module should have one reason to change. Facade, Strategy and Repository keep concerns apart.' },
  { t: 'Open / Closed', s: 'O', d: 'Open for extension, closed for modification. Add a new class instead of editing a switch (Strategy, Factory, Decorator).' },
  { t: 'Liskov Substitution', s: 'L', d: 'Any implementation of an interface must be usable wherever the interface is expected, with no surprises. Needed for Proxy, Adapter, Null Object.' },
  { t: 'Interface Segregation', s: 'I', d: 'Many small, focused interfaces beat one giant one. Clients should not depend on methods they do not use.' },
  { t: 'Dependency Inversion', s: 'D', d: 'Depend on abstractions, not concrete classes. High-level rules should not know about databases or SDKs (DI, Repository, Adapter).' },
  { t: 'Composition over inheritance', s: '+', d: 'Build behaviour by combining small objects rather than deep class trees (Decorator, Strategy, Bridge, Composite).' },
  { t: 'Encapsulate what varies', s: '+', d: 'Find the part that changes most and put it behind an interface. This is the heart of nearly every pattern.' },
  { t: 'KISS / YAGNI', s: '+', d: 'Do not add a pattern for a problem you do not have yet. Patterns solve pain; they are not decoration.' },
];

/* "I have this problem → reach for this pattern" */
export const FINDER = [
  { q: 'I need exactly one shared instance (pool, config).', a: ['singleton', 'dependency-injection'] },
  { q: 'The class to create is only known at runtime.', a: ['factory-method', 'abstract-factory'] },
  { q: 'My constructor has too many optional parameters.', a: ['builder'] },
  { q: 'Creating objects is slow but copying is cheap.', a: ['prototype', 'object-pool'] },
  { q: 'I have to reuse expensive resources (connections, threads).', a: ['object-pool', 'flyweight'] },
  { q: 'A third-party API does not match my interface.', a: ['adapter', 'facade'] },
  { q: 'Subclasses multiply along two dimensions.', a: ['bridge'] },
  { q: 'I work with trees where leaves and groups behave alike.', a: ['composite', 'visitor'] },
  { q: 'I want to add logging, caching or retries without editing the code.', a: ['decorator', 'proxy', 'chain-of-responsibility'] },
  { q: 'A subsystem is too complicated for callers.', a: ['facade', 'mediator'] },
  { q: 'I have millions of similar objects eating memory.', a: ['flyweight'] },
  { q: 'I need lazy loading or access control in front of an object.', a: ['proxy', 'lazy-loading'] },
  { q: 'A big if/else picks between algorithms.', a: ['strategy', 'state'] },
  { q: 'Many things must react when something changes.', a: ['observer', 'pubsub'] },
  { q: 'I need undo/redo, queues or replayable actions.', a: ['command', 'memento'] },
  { q: 'Behaviour depends on a lifecycle status.', a: ['state'] },
  { q: 'Several classes share the same flow with different steps.', a: ['template-method', 'strategy'] },
  { q: 'A request passes through checks or processing steps.', a: ['chain-of-responsibility'] },
  { q: 'I need to loop over a structure or paged data uniformly.', a: ['iterator'] },
  { q: 'Components are tangled, each talking to many others.', a: ['mediator', 'pubsub'] },
  { q: 'I want to add operations to a stable class family.', a: ['visitor'] },
  { q: 'Users need to define rules or filters.', a: ['interpreter', 'specification'] },
  { q: 'Business logic is mixed with SQL / the database.', a: ['repository', 'unit-of-work'] },
  { q: 'I can\'t unit test because classes build their own dependencies.', a: ['dependency-injection'] },
  { q: 'Null checks are everywhere.', a: ['null-object'] },
  { q: 'Eligibility or filter rules are duplicated.', a: ['specification'] },
  { q: 'UI, logic and data are mixed together.', a: ['mvc'] },
  { q: 'Startup is slow because I load everything up front.', a: ['lazy-loading'] },
];

/* Common pitfalls */
export const ANTI = [
  { t: 'Pattern-itis', d: 'Using a pattern because it exists, not because you have the problem. Three similar lines beat a premature abstraction.' },
  { t: 'Singleton everywhere', d: 'Global state in disguise. Hard to test, hides dependencies. Prefer injecting one shared instance.' },
  { t: 'Service Locator', d: 'Pulling dependencies from a global registry inside classes. It looks like DI but hides what a class needs.' },
  { t: 'God object', d: 'A Facade, Mediator or Manager class that slowly absorbs all logic. Split by responsibility.' },
  { t: 'Deep inheritance', d: 'Template Method and subclassing chains get brittle. Favour composition (Strategy, Decorator).' },
  { t: 'Golden hammer', d: 'Treating one favourite pattern as the answer to everything. Match the pattern to the force you are fighting.' },
  { t: 'Speculative generality', d: 'Interfaces and factories for a second implementation that never arrives. Add the abstraction when the second case appears.' },
];
