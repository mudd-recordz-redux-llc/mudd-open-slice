#!/usr/bin/env python3
"""Verify a clean open-source export before publication.

Usage:
  python3 verify_public_slice.py [--root DIR] [--allow PATH]...
                                [--require-license PATH]...

Checks forbidden top-level paths, .env/key files, obvious secret patterns,
the root LICENSE, and any explicitly required package licenses. Large files
are warnings, not failures. Exit 0 on PASS, 1 on FAIL.
"""
import argparse
import os
import re
import sys

# .git is intentionally not forbidden: a fresh clone always has one. It is excluded from the file walk.
FORBIDDEN_TOP = {
    'node_modules', 'dist', 'build', '.env', '.local', '.config',
    '.claude', 'vault', 'relays', 'inbox',
}
SECRET_PATTERNS = {
    'OpenAI-style key': re.compile(r'\bsk-[A-Za-z0-9]{20,}\b'),
    'Google API key': re.compile(r'\bAIza[0-9A-Za-z_-]{35}\b'),
    'xAI key': re.compile(r'\bxai-[A-Za-z0-9]{20,}\b'),
    'Bearer token': re.compile(r'\bBearer\s+[A-Za-z0-9._-]{20,}\b'),
    'Postgres URL with password': re.compile(r'\bpostgres(?:ql)?://[^\s:/]+:[^\s@]+@'),
    'Mongo URL with password': re.compile(r'\bmongodb(?:\+srv)?://[^\s:/]+:[^\s@]+@'),
    'Private key': re.compile(r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----'),
}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--root', default='.')
    parser.add_argument('--allow', action='append', default=[],
                        help='top-level path allowed despite the default exclusion (e.g. dist)')
    parser.add_argument('--require-license', action='append', default=[],
                        help='relative LICENSE path that must exist (repeatable)')
    args = parser.parse_args()

    root = os.path.abspath(args.root)
    forbidden = FORBIDDEN_TOP - set(args.allow)
    errors = []
    warnings = []

    for bad in sorted(forbidden):
        if os.path.exists(os.path.join(root, bad)):
            errors.append(f'forbidden top-level path: {bad}')

    file_count = 0
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in {'.git', 'node_modules'}]
        for f in filenames:
            p = os.path.join(dirpath, f)
            rel = os.path.relpath(p, root)
            file_count += 1
            if f == '.env' or (f.startswith('.env.') and f not in {'.env.example', '.env.sample'}):
                errors.append(f'{rel}: .env file')
            if f.endswith(('.pem', '.p12', '.key')):
                errors.append(f'{rel}: key-like filename')
            try:
                text = open(p, errors='ignore').read()
                size = os.path.getsize(p)
            except OSError:
                continue
            for i, line in enumerate(text.splitlines(), 1):
                for label, pat in SECRET_PATTERNS.items():
                    if pat.search(line):
                        errors.append(f'{rel}:{i}: possible {label}')
            if size > 5_000_000:
                warnings.append(f'{rel}: large file ({size} bytes)')

    if not os.path.exists(os.path.join(root, 'LICENSE')):
        errors.append('missing root LICENSE')
    for rel in args.require_license:
        if not os.path.exists(os.path.join(root, rel)):
            errors.append(f'missing required LICENSE: {rel}')

    print(f'checked {file_count} files under {root}')
    if warnings:
        print('WARNINGS:')
        for w in warnings:
            print(' -', w)
    if errors:
        print('FAIL:')
        for e in errors:
            print(' -', e)
        return 1
    print('PASS: no obvious secrets, forbidden top-level paths, or missing root license.')
    return 0


if __name__ == '__main__':
    sys.exit(main())