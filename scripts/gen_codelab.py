"""Code Lab generator helper (Python side).

Reads a JSON list of tasks on stdin, runs each snippet with real CPython and writes a JSON
list of results on stdout. For every task it can:
  * build the animation snapshots (before / after / result) from setup + call + recv
  * run the display snippet, capture its output, and append "# value" comments to print lines
Used by scripts/gen-codelab.mjs. Never shipped to the browser.
"""
import json
import sys
import traceback

LIMIT = 30


def chr_(c):
    return {' ': '\u2423', '\n': '\u21b5', '\t': '\u21e5'}.get(c, c)


def box(x):
    if isinstance(x, str):
        return '""' if x == '' else x
    return repr(x)


def snap(v):
    text = repr(v)
    if isinstance(v, list):
        k, items = 'arr', [box(x) for x in v]
    elif isinstance(v, tuple):
        k, items = 'tuple', [box(x) for x in v]
    elif isinstance(v, str):
        k, items = 'str', [chr_(c) for c in v]
    elif isinstance(v, dict):
        k, items = 'map', [[box(a), box(b)] for a, b in v.items()]
    elif isinstance(v, (set, frozenset)):
        k, items = 'set', [box(x) for x in v]
    else:
        return {'k': 'val', 'text': text}
    out = {'k': k, 'items': items[:LIMIT], 'text': text}
    if len(items) > LIMIT:
        out['more'] = True
    return out


def make_print(per, out):
    def p(*args, sep=' ', end='\n', file=None, flush=False):
        sep = ' ' if sep is None else sep
        end = '\n' if end is None else end
        raw = sep.join(str(a) for a in args)
        out.append(raw + end)
        ln = sys._getframe(1).f_lineno
        per.setdefault(ln, []).append({'raw': raw, 'rep': ' '.join(repr(a) for a in args)})
    return p


def annotate(code, per, mode):
    lines = code.split('\n')
    texts = {}
    for i in range(len(lines)):
        calls = per.get(i + 1)
        if not calls or len(calls) != 1 or '#' in lines[i]:
            continue
        t = calls[0]['rep'] if mode == 'repr' else calls[0]['raw']
        if '\n' in t:
            if mode == 'repr':
                t = t.replace('\n', '\\n')
            else:
                continue
        if len(t) > 90:
            continue
        texts[i] = t
    idx = sorted(texts)
    a = 0
    while a < len(idx):
        b = a
        while b + 1 < len(idx) and idx[b + 1] == idx[b] + 1:
            b += 1
        group = idx[a:b + 1]
        col = min(max(len(lines[i]) for i in group) + 2, 52)
        for i in group:
            lines[i] = lines[i] + ' ' * max(2, col - len(lines[i])) + '# ' + texts[i]
        a = b + 1
    return '\n'.join(lines)


def run_task(t):
    res = {'key': t['key']}
    try:
        v = t.get('viz')
        if v:
            ns = {'__name__': '__main__', 'print': lambda *a, **k: None}
            if v.get('setup'):
                exec(compile(v['setup'], '<setup>', 'exec'), ns)
            recv = v.get('recv')
            pre = snap(eval(recv, ns)) if recv else None
            r = None
            has_call = v.get('call') is not None
            if has_call:
                r = eval(v['call'], ns)
            if v.get('stmt'):
                exec(compile(v['stmt'], '<stmt>', 'exec'), ns)
            post = snap(eval(recv, ns)) if recv else None
            res['viz'] = {'pre': pre, 'post': post, 'res': snap(r) if has_call else None}
        per, out = {}, []
        ns = {'__name__': '__main__', 'print': make_print(per, out)}
        exec(compile(t['code'], '<exec>', 'exec'), ns)
        res['code'] = annotate(t['code'], per, t.get('mode', 'raw'))
        res['out'] = ''.join(out).rstrip('\n')
    except BaseException:
        res['error'] = traceback.format_exc()
    return res


if __name__ == '__main__':
    tasks = json.load(sys.stdin)
    sys.stdout.reconfigure(encoding='utf-8')
    json.dump([run_task(t) for t in tasks], sys.stdout, ensure_ascii=False)
