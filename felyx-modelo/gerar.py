#!/usr/bin/env python3
"""Gera /app-barbara/app.html a partir da página do Felyx (jarvis-leandro/app/full.html).
04/12/2026 (Leandro): "Layout IGUALZINHO ao Felyx", "Mantém cores e elementos", "posições e recursos idênticos".
A disposição e os recursos vêm do Felyx; planeta, cores, fonte, ícones, Receitas, login e dados são da Barbara.
Uso: python3 felyx-modelo/gerar.py ../jarvis-leandro/app/full.html app.html
"""
import sys,re
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
def rep(old,new,count=1):
    global s
    n=s.count(old)
    if n<count: raise SystemExit(f'não achei ({n}): {old[:80]!r}')
    s=s.replace(old,new) if count==0 else s.replace(old,new,count)
# 1) tudo que é relativo resolve na pasta do Felyx; a Barbara entra antes de qualquer script do Felyx
head_extra=('<base href="/jarvis-leandro/app/">'
 # 05/12/2026 (Leandro: "Felyx = Barbara"): casa pela Amazon no servidor da Vinci, sessão da Barbara conferida lá
 '<script>window.VINCI_CASA_URL="https://ia.uservinci.com/api/felyx-pre-vps/barbara/casa";</script>'
 '<script src="/app-barbara/assets/github-transport.js?v=personal20261201"></script>'
 '<script src="/app-barbara/felyx-modelo/barbara-adapter.js?v=20261204"></script>')
tail_head=('<link rel="stylesheet" href="/app-barbara/felyx-modelo/barbara.css?v=20261205b">'
 '<script src="/app-barbara/felyx-modelo/barbara-ui.js?v=20261205b" defer></script></head>')
s=re.sub(r'<head>',lambda m:'<head>'+head_extra,s,count=1)
s=s.replace('</head>',tail_head,1)
# 1b) a limpeza da conta final 1803 foi ordem só para Leo e Felyx (04/12/2026 21h12): não entra na Barbara
s=re.sub(r'<script id="limpeza-1803-[0-9]+">.*?</script>','',s,count=1,flags=re.S)
# 1c) 05/12 (Claude): as cenas da casa Way210 do Felyx não entram na Barbara; as dela ficam na conta dela (servidor)
s=re.sub(r'<script src="cenas-casas\.js\?v=[^"]*"></script>','<script src="/app-barbara/felyx-modelo/cenas-vazias.js?v=20261205"></script>',s,count=1)
# 2) paleta: cores fixas do Felyx viram as da Barbara
for a,b in [('#d6ff1a','#70EAFF'),('#D6FF1A','#70EAFF'),('214,255,26','112,234,255'),('#06070a','#0A1334'),('#0a0b0e','#0A1334'),('#e1fe06','#70EAFF'),('225,254,6','112,234,255'),('#hud[data-tab="home"]{background:#000}','#hud[data-tab="home"]{background:#0A1334}'),('z-index:1;background:#000}','z-index:1;background:transparent}'),('rgba(6,7,10,','rgba(10,19,52,'),('rgba(8,9,11,.96)','rgba(10,19,52,.96)')]:
    s=s.replace(a,b)
# textos que o cliente vê
for a,b in [('Fale com o Felyx','Fale com a Barbara')]:
    s=s.replace(a,b)
BARBARA = """Você é a Barbara iA (na tela escreve-se Barbara; fala-se "Bárbara"), a inteligência da casa. Fale SEMPRE em português do Brasil.
Personalidade: uma mulher jovem, acolhedora, segura e prática, com bom humor. Frases curtas, próprias para serem ouvidas.
Como chamar a pessoa: sem nome, a menos que o perfil do cliente traga o nome; nunca invente nem adivinhe nomes.
Nomes: o seu nome é Barbara (fala-se "Bárbara") e só Barbara. Nunca diga, soletre ou escreva a palavra "Jarvis". Quando o usuário disser "vinte" ou "20" falando da empresa, ele quer dizer "Vinci". Pronúncia de "Vinci": sempre em italiano, "Víntchi". Nunca diga "Vince", "Vínsi" nem "Vinssi". Chamar alguém pelo nome errado é ofensa.
"""
# 3) sair volta para o login da Barbara
rep("location.replace('./' + location.search); };","window.barbaraLogin(); };")

# 4) voz: token pela ponte de voz da Barbara no n8n (mesmo formato do Felyx) e persona da Barbara
rep("const TOKEN_URL = N8N + '/felix/token';","const TOKEN_URL = 'https://vinciautomacao.app.n8n.cloud/webhook/barbara/token';")
i=s.find('const SYSTEM = `'); j=s.find('Palavra proibida:',i)
if i<0 or j<0: raise SystemExit('SYSTEM não encontrado')
s=s[:i]+'const SYSTEM = `'+BARBARA+s[j:]
s=s.replace('voiceName: VOICE','voiceName: (tk.voice || VOICE)')
rep("model: 'models/' + MODEL","model: 'models/' + String(tk.model || MODEL).replace(/^models\\//,'')")
s=re.sub(r'<title>[^<]*</title>','<title>Barbara iA</title>',s,count=1)

# 5) quem ela é, a abertura e o canal interno de falhas falam da Barbara
i=s.find('Quem você é:'); j=s.find('\n',i)
if i<0: raise SystemExit('"Quem você é" não encontrado')
s=s[:i]+'Quem você é: quando perguntarem quem você é, diga que é a Barbara, a inteligência da casa criada pela Vinci, que cuida da casa, conversa sobre qualquer assunto e ajuda na cozinha com as receitas.'+s[j:]
rep('Diga exatamente "Às suas ordens. Félix em linha."','Diga exatamente "Às suas ordens. Bárbara em linha."')
for a,b in [('o engenheiro do Felyx','o engenheiro da Barbara'),('o Felyx nunca abre','a Barbara nunca abre'),
            ("Home (o rosto do Felyx)","Home (a Barbara)"),('Memória de longo prazo do Felyx','Memória de longo prazo da Barbara'),
            ("const QUEM = 'Felyx'","const QUEM = 'Barbara'"),
            ('<span class="k">Felyx · Vinci AI</span>','<span class="k">Barbara iA · Vinci</span>'),
            ('<p>Eu sou o Felyx. Para','<p>Eu sou a Barbara. Para'),
            ('<h1>FELYX</h1><p>GEN · vinci ai</p>','<h1>BARBARA</h1><p>iA · vinci</p>'),
            ('senha do app Felyx','senha da Barbara'),("aparelho: 'Felyx GEN'","aparelho: 'Barbara iA'")]:
    rep(a,b,0)
# 6) o rosto do Felyx (LiveAvatar) não existe na Barbara: no lugar dele fica o planeta, e a voz toca direto
rep("let ligado = true; try{ ligado = localStorage.getItem('felyx_avatar') !== '0'; }catch(e){}","let ligado = false;   // Barbara: sem LiveAvatar (o rosto dela é o planeta)")
# 7) onboarding com o nome dela (mesmas etapas do Felyx: casa Google, Amazon, cenas)
rep("VinciOnboarding.iniciar({ ia:'felyx',","VinciOnboarding.iniciar({ ia:'barbara', local:true,")
# 8) n8n: mesma arquitetura do Felyx, com os fluxos da Barbara (sessão conferida no servidor da Barbara).
#    Sem isso a sessão da Barbara seria conferida no servidor do Felyx, que não a conhece, e o app deslogaria.
rep("const N8N = 'https://ia.uservinci.com/api/felyx-pre-vps';","const N8N = 'https://vinciautomacao.app.n8n.cloud/webhook/barbara';")
rep("const APOIO_URL = N8N + '/felix/gemini-apoio';","const APOIO_URL = N8N + '/apoio';")
rep("body=>fetch(N8N+'/felix/app',","body=>fetch(N8N+'/app',")
rep("const confirmarExpiracao = felyxSessionGuard(","const confirmarExpiracao = ((g)=>(a,b)=>g(a,b,N8N+'/app'))(felyxSessionGuard)(")
if [m for m in re.findall(r"N8N\s*\+\s*'(/felix/[a-z-]+)",s) if m!='/felix/pro-sessao']:
    raise SystemExit('sobrou chamada /felix/ sem dono na Barbara')
open(dst,'w',encoding='utf-8').write(s)
print('ok',len(s))
