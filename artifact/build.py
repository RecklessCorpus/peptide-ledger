import re,sys
src=open('public/index.html').read()
st=open('artifact/storage.js').read()
s=src
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:80],s.count(a)); s=s.replace(a,b)
# head
i=s.index('<style>')
head='''<title>Peptide Ledger</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
'''
s=head+s[i:]
s=s.replace('</head>\n','').replace('</head>','')
s=re.sub(r'<body[^>]*>\n?','',s,count=1)
s=s.replace('</body>\n','').replace('</body>','').replace('</html>\n','').replace('</html>','')
# css: signed-out pill offset
rep(".tabbar button[aria-current=page]{color:var(--accent)}\n",".tabbar button[aria-current=page]{color:var(--accent)}\n/* signed out: Claude shows a sign-in pill along the bottom edge, so lift the bar above it */\nbody.so .tabbar{bottom:64px;box-shadow:0 64px 0 0 var(--bg)}\nbody.so .fab{bottom:calc(140px + env(safe-area-inset-bottom,0px))}\nbody.so{padding-bottom:180px}\n")
# header
s=re.sub(r'<button type="button" class="btn primary sm" id="signinBtn">Sign in</button><button type="button" class="chip" id="sync"[^>]*>(<i></i><span>Local</span>)</button>',r'<span class="chip" id="sync">\1</span>',s,count=1)
assert '<span class="chip" id="sync">' in s
# remove banner + account card
s=re.sub(r'    <div class="card" id="syncBanner".*?\n','',s,count=1)
s=re.sub(r'    <div class="card" id="acctCard">.*?</div>\n    </div>\n','',s,count=1,flags=re.S)
assert 'id="acctCard"' not in s and 'id="syncBanner"' not in s
rep('<script src="supabase.js"></script>\n','')
# storage swap
a=s.index('/* ---------- storage'); b=s.index('/* ---------- math ---------- */')
s=s[:a]+st+s[b:]
# renderAll
s=re.sub(r"\n  \$\('#syncNote'\)\.textContent=base\?.*?\n  if\(!base\)setSync\('','This device'\);\n",
 "\n  $('#syncNote').textContent=base?'Your data is saved to your Claude account and available on any device where you open this page. A backup copy is still a good idea.':'Your data is saved in this browser only. Copy a backup now and then, because clearing website data erases it.';\n  if(!base)setSync('','This device');\n  document.body.classList.toggle('so',!base);\n",s,count=1,flags=re.S)
rep("renderCalc();renderAcct();","renderCalc();")
# handlers
s=re.sub(r"\$\('#sync'\)\.onclick=openAccount;.*?\n","",s,count=1)
rep("$('#acctBtn').onclick=openAccount;\n","")
# saveFile
a=s.index('function saveFile(name,data){'); b=s.index('function csvText(){')
s=s[:a]+'''async function saveFile(name,data){
  try{var dl=await window.claude.use('downloads');if(!dl){msg('Saving files is not available here. Use Copy backup instead.',true);return}
    await dl.save({filename:name,data:data});msg('Saved '+name)}catch(e){msg(e&&e.code==='declined'?'Save cancelled.':'Could not save a file here. Use Copy backup instead.',true)}
}
'''+s[b:]
# Claude's frame already handles the top safe area; adding it again pushes the header down
rep("padding-block:calc(14px + env(safe-area-inset-top,0px)) 110px","padding-block:14px 110px")
# About: account-data line not applicable
rep("Account help: <a href=\"mailto:kris@recklesscorpus.com\" style=\"color:var(--accent)\">kris@recklesscorpus.com</a>. Requests to access or restore your account data must come from you, in writing, to this address.","Other questions: <a href=\"mailto:kris@recklesscorpus.com\" style=\"color:var(--accent)\">kris@recklesscorpus.com</a>. Your data is stored in your own Claude account, which I cannot see.")
# ack spacer for Claude pill
s=s.replace('<div style="height:24px" aria-hidden="true"></div>','<div style="height:96px" aria-hidden="true"></div>')
s=s.replace("All data is saved in this browser only","All data is saved in this browser only")
open('artifact/index.html','w').write(s)
# leftover references check
for w in ['sb.','openAccount','openAuth','renderAcct','flushNow','anyDirty','curUid','lastErr','supabase','signinBtn','bnUp','acctBtn','ownerPending','PRIV','Supabase']:
    c=s.count(w)
    if c: print('LEFTOVER',w,c)
print('lines',s.count('\n'))
s=open('artifact/index.html').read()
s='\n'.join(l for l in s.split('\n') if not l.startswith('var SB_URL='))
open('artifact/index.html','w').write(s)
