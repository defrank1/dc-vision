"""The GitHub setup and the project notes, checked without running them: python3 tests/workflow/config.test.py   (needs: pip install pyyaml)
Publishing stays in deploy.yml and only from main; pull requests get no secrets or write access; forms, roles and skills are readable; links in the notes lead somewhere."""
import pathlib, re, sys, yaml
ROOT = pathlib.Path(__file__).resolve().parents[2]; bad = []
def check(n, v, x=''): print('PASS' if v else 'FAIL', n, x or ''); v or bad.append(n)
flows = {p.name: (p.read_text(), yaml.safe_load(p.read_text())) for p in sorted((ROOT / '.github/workflows').glob('*.y*ml'))}
check('both workflows are there', set(flows) == {'deploy.yml', 'candidate.yml'}, sorted(flows))
# YAML reads the key "on" as true
for name, (text, w) in flows.items():
    on = w.get('on', w.get(True)); on = {on: None} if isinstance(on, str) else dict.fromkeys(on) if isinstance(on, list) else on
    risky = set(on) - {'push', 'pull_request', 'workflow_dispatch'}; check(f'{name}: starts only on a push, a pull request or by hand', not risky, risky)
    if 'push' in on: check(f'{name}: a push counts only on main', on['push'] == {'branches': ['main']}, on['push'])
    check(f'{name}: reads only, unless a job says otherwise', w.get('permissions') == {'contents': 'read'}); check(f'{name}: every job has a time limit', all(0 < j.get('timeout-minutes', 0) <= 30 for j in w['jobs'].values())); check(f'{name}: no secrets', not re.search(r'\bsecrets\b', re.sub(r'#.*', '', text), re.I))
    typed = [r for j in w['jobs'].values() for s in j.get('steps', []) for r in re.findall(r'\$\{\{[^}]*\}\}', s.get('run', '')) if 'matrix.' not in r]; check(f'{name}: nothing typed by a person is pasted into a command', not typed, typed)
    writes = {j: d['permissions'] for j, d in w['jobs'].items() if 'write' in str(d.get('permissions', ''))}
    if name != 'deploy.yml': check(f'{name}: no job can write or publish', not writes and 'deploy-pages' not in text and 'upload-pages-artifact' not in text, writes)
d = flows['deploy.yml'][1]['jobs']
check('publishing needs main, and never a pull request', d['deploy']['if'] == "${{ github.event_name != 'pull_request' && github.ref == 'refs/heads/main' }}" and d['deploy']['needs'] == 'check', d['deploy']['if'])
check('only publishing and tagging can write', {j: v['permissions'] for j, v in d.items() if 'permissions' in v} == {'deploy': {'pages': 'write', 'id-token': 'write'}, 'release': {'contents': 'write'}}); check('tagging waits for publishing', d['release']['needs'] == 'deploy')
c = flows['candidate.yml'][1]; out = [s for j in c['jobs'].values() for s in j['steps'] if s.get('uses', '').startswith('actions/checkout')]; check('candidate checks never keep a login after fetching the code', len(out) == len(c['jobs']) and all(s['with'].get('persist-credentials') is False for s in out)); check('a newer push stops the older candidate checks', c['concurrency']['cancel-in-progress'] is True)
for j in ('preview', 'full'): check(f'{j}: needs its label and this repository, not a fork', 'labels.*.name' in c['jobs'][j]['if'] and c['jobs'][j]['if'].endswith(' && github.event.pull_request.head.repo.full_name == github.repository') and '||' not in c['jobs'][j]['if'])
for t in c['jobs']['full']['strategy']['matrix']['test']: check(f'full check {t} exists', (ROOT / 'tests' / f'{t}.py').is_file())
form = yaml.safe_load((ROOT / '.github/ISSUE_TEMPLATE/task.yml').read_text()); check('the task form has a name, a description and fields', all(form.get(k) for k in ('name', 'description', 'body')) and all(f.get('type') == 'markdown' or f.get('id') and f['attributes'].get('label') for f in form['body']))
for p in [*sorted((ROOT / '.claude/agents').glob('*.md')), *sorted((ROOT / '.claude/skills').glob('*/SKILL.md'))]:
    m = re.match(r'---\n(.*?)\n---\n(.+)', p.read_text(), re.S); h = yaml.safe_load(m[1]) if m else {}; own = p.stem if p.name != 'SKILL.md' else p.parent.name; check(f'{p.relative_to(ROOT)}: named and described', h.get('name') == own and len(h.get('description', '')) > 30)
notes = [ROOT / 'CLAUDE.md', *sorted((ROOT / 'docs/workflow').glob('*.md')), ROOT / 'docs/PRODUCT.md', ROOT / 'docs/DECISIONS.md', *sorted((ROOT / '.claude').rglob('*.md'))]
for p in notes:
    dead = [l for l in re.findall(r'\]\(([^)#\s]+)[^)]*\)', p.read_text()) if not l.startswith(('http', 'mailto:')) and not (p.parent / l).exists()]; check(f'{p.relative_to(ROOT)}: links lead somewhere', not dead, dead)
n = len((ROOT / 'CLAUDE.md').read_text().splitlines()); check('CLAUDE.md is short', n <= 90, f'{n} lines')
print(f'{len(bad)} FAILED: ' + '; '.join(bad) if bad else 'All passed.'); sys.exit(bool(bad))
