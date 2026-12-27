import subprocess
def ed(p,*R):
  t=open(p).read()
  for a,b in R:
    assert a in t,(p,a[:90]); t=t.replace(a,b)
  open(p,'w').write(t); f=p.split('/')[-1][:-3]
  if p.endswith('.js'): open(f'/tmp/{f}.mjs','w').write(t); r=subprocess.run(['node','--check',f'/tmp/{f}.mjs'],capture_output=True,text=True); print(p,r.stderr[:600] or 'ok')
