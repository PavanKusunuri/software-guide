import { useMemo, useState } from 'react';
import Shell from '../learn/Shell.jsx';
import { Sec, Callout, Related, rich } from '../learn/parts.jsx';
import { useNav } from '../nav/NavContext.jsx';
import { LIBRARY, LIB_GROUPS } from './content.js';
import { ARTICLES } from './articles.js';
import { BLOGS, BOOKS, SOURCES } from './lists.js';
import './library.css';

const LEVEL = ['', 'easy to read', 'takes some time', 'demanding'];
const COUNT = ARTICLES.reduce((n, t) => n + t.items.length, 0);
const Ext = ({ href, children }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>;
const Unchecked = () => <i title="This site refuses automated requests, so nobody has confirmed the link">not checked</i>;

function Landmark({ p }) {
  const nav = useNav();
  return (
    <>
      <section className="pbl-callout"><b>😖 The problem</b><p>{rich(p.problem)}</p></section>
      <Sec icon="💡" title="The ideas"><ol className="lb-ideas">{p.ideas.map((x) => <li key={x}>{rich(x)}</li>)}</ol></Sec>
      <Sec icon="⚖️" title="What it gave up"><p>{rich(p.gaveUp)}</p></Sec>
      <Sec icon="🌱" title="What came of it"><p>{rich(p.legacy)}</p></Sec>
      <Callout title="Read the original"><Ext href={p.read}>Paper or official document ↗</Ext> · {LEVEL[p.level]}</Callout>
      <Related items={p.links} onGo={nav.go} />
    </>
  );
}

function Articles() {
  const nav = useNav();
  const [q, setQ] = useState('');
  const topics = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return ARTICLES;
    return ARTICLES.map((a) => ({ ...a, items: a.items.filter((i) => `${a.title} ${i[0]} ${i[1]}`.toLowerCase().includes(t)) })).filter((a) => a.items.length);
  }, [q]);
  return (
    <>
      <p className="lb-lead">{COUNT} articles in {ARTICLES.length} topics. Read the matching lesson first, then compare it with what the team really did.</p>
      <input className="lb-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter: Kafka, Netflix, cache…" aria-label="Filter articles" />
      {topics.map((a) => (
        <Sec key={a.topic} icon={a.icon} title={a.title}>
          <ul className="lb-links">{a.items.map((i) => <li key={i[2]}><Ext href={i[2]}><b>{i[0]}</b><small>{i[1]}</small></Ext>{!i[3] && <Unchecked />}</li>)}</ul>
          <Related items={a.links} onGo={nav.go} />
        </Sec>
      ))}
      {!topics.length && <p className="lb-lead">Nothing found. Try another word.</p>}
      <p className="lb-note">Selected from <Ext href="https://github.com/binhnguyennus/awesome-scalability">Awesome Scalability</Ext> by Binh Nguyen (MIT licence). All links were requested in December 2026, and those that no longer worked were left out. “Not checked” means that the site refuses automated requests. Some articles are years old: the ideas last longer than the version numbers.</p>
    </>
  );
}

function Blogs() {
  return (
    <>
      <p className="lb-lead">Choose three that match your interests, and read one article a week.</p>
      {BLOGS.map((g) => (
        <Sec key={g.group} icon={g.icon} title={g.group}>
          <ul className="lb-links">{g.items.map((b) => <li key={b[0]}><Ext href={b[1]}><b>{b[0]}</b><small>{b[2]}</small></Ext>{!b[3] && <Unchecked />}</li>)}</ul>
        </Sec>
      ))}
      <p className="lb-note">Inspired by <Ext href="https://github.com/kilimchoi/engineering-blogs">Engineering Blogs</Ext> by Kilim Choi and contributors (CC BY-SA 4.0), where you find hundreds more, including personal blogs. This selection and the descriptions are our own.</p>
    </>
  );
}

function Books() {
  return (
    <>
      <p className="lb-lead">If you read only one, read the first.</p>
      {BOOKS.map((g) => (
        <Sec key={g.group} icon={g.icon} title={g.group}>
          <ul className="lb-links">{g.items.map(([title, by, href, why, free, level]) => (
            <li key={title}><Ext href={href}><b>{title}</b><small>{by}</small></Ext>{free && <em>free</em>}<i>{LEVEL[level]}</i><p>{why}</p></li>
          ))}</ul>
        </Sec>
      ))}
      <Sec icon="🙏" title="The collections this guide was checked against">
        <p className="lb-lead">We compared our topics with these seven collections and filled the gaps. The explanations, simulators and code here are written from scratch. All seven are worth a visit.</p>
        <ul className="lb-links">{SOURCES.map(([name, by, href, licence]) => <li key={href}><Ext href={href}><b>{name}</b><small>{by}</small></Ext><i>Licence: {licence}</i></li>)}</ul>
      </Sec>
    </>
  );
}

const LISTS = { articles: Articles, blogs: Blogs, books: Books };

function Page({ item, ctx }) {
  const List = LISTS[item.id];
  const read = ctx.done.includes(item.id);
  return (
    <>
      {List ? <List /> : <Landmark p={item} />}
      <p className="lb-done"><button onClick={() => ctx.markDone(item.id)} disabled={read}>{read ? '✓ Read' : 'Mark as read'}</button></p>
    </>
  );
}

export default function Library() {
  const groups = useMemo(() => LIB_GROUPS.map((g) => ({ ...g, items: LIBRARY.filter((x) => x.cat === g.id) })), []);
  return (
    <Shell
      ep="library" param="b" storeKey="scalelab.library.done" groups={groups} unit="read"
      eyebrow="🏛️ Library"
      heading="Learn from the people who built it"
      intro="Most tools of today go back to a few systems. If you know which problem each one solved, and what it gave up for that, everything newer is easier to understand. After that: articles, blogs, books and courses."
      render={(item, ctx) => <Page key={item.id} item={item} ctx={ctx} />}
    />
  );
}
