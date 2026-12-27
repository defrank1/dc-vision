import subprocess,sys,zipfile,os,glob
from concurrent.futures import ThreadPoolExecutor
def g(n):
  if glob.glob(n+'/*Color*'): return n,'ok'
  subprocess.run(['curl','-sL','-m','120','-A','Mozilla/5.0',f'https://ambientcg.com/get?file={n}_1K-JPG.zip','-o',n+'.zip'])
  try: zipfile.ZipFile(n+'.zip').extractall(n); return n,'ok'
  except Exception as e: return n,str(e)[:60],os.path.getsize(n+'.zip')
with ThreadPoolExecutor(4) as p: print(list(p.map(g,sys.argv[1:])))
