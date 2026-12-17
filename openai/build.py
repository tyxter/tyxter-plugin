"""Build the OpenAI directory or private rehearsal ZIP with the Python standard library."""

import argparse
import json
import struct
from pathlib import Path
from urllib.parse import urlsplit
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

HERE = Path(__file__).resolve().parent
SOURCE = HERE / 'tyxter'
ROOT = HERE.parent
HELPER = 'skills/test-sandbox-webhooks/scripts/write_listener_compose.py'


def check(condition, reason):
    if not condition:
        raise ValueError(reason)


def public_url(value):
    url = urlsplit(value)
    return (url.scheme == 'https' and url.hostname and url.username is None
            and len(value) <= 1024 and not any(c.isspace() for c in value))


def assemble(private=False, demo_url=None):
    manifest = json.loads((SOURCE / 'plugin.json').read_text(encoding='utf-8'))
    host = json.loads((ROOT / '.codex-plugin/plugin.json').read_text(encoding='utf-8'))
    for field in ['name', 'version']:
        check(manifest[field] == host[field], f'{field} must match the Codex manifest')
    meta = manifest['extensions']['com.openai']
    if private:
        del meta['review'], meta['publication']
    elif demo_url:
        check(public_url(demo_url), 'Expected a publicly viewable HTTPS recording URL')
        meta['review']['demo_recording_url'] = demo_url

    # Ship only runtime files. Never walk the checkout or copy a host marketplace.
    files = {
        'plugin.json': (json.dumps(manifest, ensure_ascii=False, indent=2) + '\n').encode(),
        'mcp.json': (SOURCE / 'mcp.json').read_bytes(),
        'LICENSE': (ROOT / 'LICENSE').read_bytes(),
        'assets/tyxter.png': (SOURCE / 'assets/tyxter.png').read_bytes(),
        HELPER: (ROOT / HELPER).read_bytes(),
    }
    names = {f.parent.name for f in (ROOT / 'skills').glob('*/SKILL.md')} | {'connect-tyxter'}
    check(names == {p.parent.name for p in (SOURCE / 'skills').glob('*/SKILL.md')},
          'Check directory skill coverage against the shared skills')
    for name in sorted(names):
        path = f'skills/{name}/SKILL.md'
        f = SOURCE / path
        check(not f.is_symlink() and f.resolve().is_relative_to(SOURCE), f'Unsafe path {path}')
        data = f.read_bytes()
        check(data.startswith(f'---\nname: {name}\ndescription: '.encode()) and
              b'\n---\n' in data and len(data) <= 1024 ** 2, f'Invalid skill {path}')
        files[path] = data
    return files


def validate(archive, private):
    manifest = json.loads(archive.read('plugin.json'))
    meta = manifest['extensions']['com.openai']
    check('apps' not in manifest and 'apps' not in meta and '.app.json' not in archive.namelist(),
          'Do not package account bindings')
    info = meta['interface']
    for key, limit in [('displayName', 30), ('shortDescription', 30),
                       ('developerName', 80), ('longDescription', 4000)]:
        check(0 < len(info[key].strip()) <= limit, f'Invalid {key}')
    for key in ('websiteURL', 'supportURL', 'privacyPolicyURL', 'termsOfServiceURL'):
        check(public_url(info[key]), f'Invalid {key}')
    prompts = info['defaultPrompt']
    check(1 <= len(prompts) <= 3 and len({' '.join(p.split()) for p in prompts}) == len(prompts)
          and all(p.strip() and len(p) <= 128 and '\n' not in p and '@' not in p for p in prompts),
          'Invalid starter prompts')
    for key, minimum in [('logo', 256), ('composerIcon', 48)]:
        png = archive.read(info[key].removeprefix('./'))
        width, height = struct.unpack('>II', png[16:24])
        check(png.startswith(b'\x89PNG\r\n\x1a\n') and len(png) <= 5 * 1024 ** 2
              and minimum <= width == height <= 4096, f'Invalid image {key}')
    check(meta['onboardingSkill'].removeprefix('./') in archive.namelist(), 'Missing onboarding')
    servers = json.loads(archive.read('mcp.json'))['mcpServers']
    check(len(servers) == 1, 'Review cases describe one remote MCP server')
    server = servers['tyxter-messaging']
    auth = server['extensions']['com.openai']['auth']
    check(server['url'] == 'https://api.tyxter.com/mcp' and server['type'] == 'streamable-http'
          and 'headers' not in server and auth['type'] == 'oauth'
          and auth['client'] == {'mode': 'dcr'} and auth['defaultScopes'] == ['mcp:read'],
          'Expected shared Tyxter OAuth and initial read access')
    for field, route in [('authorizationUrl', 'authorize'), ('tokenUrl', 'token'),
                         ('registrationUrl', 'register')]:
        check(auth[field] == f'https://api.tyxter.com/oauth/{route}', f'Invalid {field}')
    if not private:
        cases = meta['review']['test_cases']
        check(len(cases['positive']) == 5 and len(cases['negative']) == 3, 'Wrong review case count')
        for kind, entries in cases.items():
            keys = ['description', 'prompt']
            if kind == 'positive':
                keys.extend(['tools_triggered', 'expected_behavior'])
            for case in entries:
                check(all(isinstance(case[k], str) and case[k].strip() for k in keys),
                      f'Incomplete {kind} case')
        check(meta['publication']['release_notes'].strip(), 'Missing release notes')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--private', action='store_true', help='Omit directory review and targeting')
    mode.add_argument('--demo-url', help='Include a verified, reviewer-accessible recording URL')
    parser.add_argument('--out', type=Path, help='Directory for build output')
    args = parser.parse_args()
    files = assemble(args.private, args.demo_url)
    version = json.loads(files['plugin.json'])['version']
    kind = 'private' if args.private else ('directory' if args.demo_url else 'draft')
    folder = (args.out or HERE / 'dist').resolve()
    check(not folder.is_relative_to(SOURCE), 'Keep build output outside the package')
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / f'tyxter-{version}-{kind}.zip'
    with ZipFile(target, 'w') as archive:
        for name, body in files.items():
            entry = ZipInfo(name)
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, body, compress_type=ZIP_DEFLATED)
    with ZipFile(target) as archive:
        check(archive.namelist() == list(files) and archive.testzip() is None, 'Bad ZIP')
        validate(archive, args.private)
    print(target)
    if kind == 'draft':
        print('Draft only. Add a verified demo with --demo-url before submission.')


if __name__ == '__main__':
    main()
