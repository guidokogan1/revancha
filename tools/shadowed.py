import re
import sys

path = sys.argv[1]
css = open(path).read()


def blocks(text):
    out, depth, start, head = [], 0, 0, 0
    i = 0
    while i < len(text):
        ch = text[i]
        if ch == '{':
            if depth == 0:
                head = start
                body_start = i + 1
            depth += 1
        elif ch == '}':
            depth -= 1
            if depth == 0:
                out.append((head, body_start, i, text[head:body_start - 1].strip()))
                start = i + 1
        i += 1
    return out


def decls(body):
    parts, depth, cur = [], 0, ''
    for ch in body:
        if ch == '(':
            depth += 1
        elif ch == ')':
            depth -= 1
        if ch == ';' and depth == 0:
            parts.append(cur)
            cur = ''
        else:
            cur += ch
    if cur.strip():
        parts.append(cur)
    return parts


def prune(text):
    rules = blocks(text)
    later = {}
    kill = {}
    for idx in range(len(rules) - 1, -1, -1):
        head, b0, b1, sel = rules[idx]
        if sel.startswith('@'):
            continue
        key = re.sub(r'\s+', ' ', sel)
        keep = []
        for d in decls(text[b0:b1]):
            if ':' not in d:
                keep.append(d)
                continue
            prop, val = d.split(':', 1)
            prop = prop.strip().lower()
            imp = '!important' in val
            seen = later.get((key, prop))
            if seen is not None and (seen or not imp) and not prop.startswith('--'):
                continue
            later[(key, prop)] = imp or bool(seen)
            keep.append(d)
        kill[idx] = ';'.join(keep)
    result, last = [], 0
    for idx, (head, b0, b1, sel) in enumerate(rules):
        if sel.startswith('@'):
            result.append(text[last:b0])
            result.append(prune(text[b0:b1]))
            last = b1
            continue
        result.append(text[last:b0])
        result.append(kill[idx])
        last = b1
    result.append(text[last:])
    return ''.join(result)


new = prune(css)
new = re.sub(r'(^|\})([^{}@]+)\{\}', r'\1', new)
open(path, 'w').write(new)
print(len(css), '->', len(new))
