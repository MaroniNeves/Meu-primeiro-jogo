# ruiva: reduz só pela forma, abre UV novo e copia cor e pesos do modelo original
import json,struct,io,numpy as np,xatlas,fast_simplification as fs
from PIL import Image,ImageFilter
from scipy.spatial import cKDTree
b=open('4.glb','rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:]
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride')
    if s and s!=np.dtype(t).itemsize*k:
        r=np.ndarray((a['count'],k),t,B,o,(s,np.dtype(t).itemsize))
    else:r=np.frombuffer(B,t,a['count']*k,o).reshape(-1,k)
    if a.get('normalized'):r=r/np.iinfo(r.dtype).max
    return r
p=j['meshes'][0]['primitives'][0];A=p['attributes'];P=acc(A['POSITION']).astype('f4');UV=acc(A['TEXCOORD_0']).astype('f4');I=acc(p['indices']).reshape(-1,3).astype('i8');J=acc(A['JOINTS_0']).astype(int);W=acc(A['WEIGHTS_0']).astype('f4')
im=j['images'][0];v=j['bufferViews'][im['bufferView']];T=np.asarray(Image.open(io.BytesIO(B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB'));print(P.shape,I.shape,T.shape,P.min(0),P.max(0))
q,iv=np.unique(np.round(P,5),axis=0,return_inverse=True);iv=iv.ravel();F=iv[I];F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])];print('soldado',len(q),len(F))
# rosto e mãos guardam mais detalhe: reduz em duas partes? forma única com preservação de borda
V2,F2=fs.simplify(q.astype('f4'),F.astype('i4'),target_count=46000,agg=4);print('reduzido',V2.shape,F2.shape)
at0=xatlas.Atlas();at0.add_mesh(V2,F2.astype('u4'));po=xatlas.PackOptions();po.padding=3;po.resolution=2048;po.bilinear=True;at0.generate(pack_options=po);vm,ni,nuv=at0[0];print('atlas',at0.width,at0.height,at0.atlas_count);print('uv',len(vm))
VN=V2[vm];S=2048
# cor: pontos do original (vértices e centros de face) -> texel
c=P[I].mean(1);uc=UV[I].mean(1);src=np.vstack([P,c]);su=np.vstack([UV,uc]);col=T[np.clip((su[:,1]%1*T.shape[0]).astype(int),0,T.shape[0]-1),np.clip((su[:,0]%1*T.shape[1]).astype(int),0,T.shape[1]-1)].astype('f4')
kd=cKDTree(src);pos=np.zeros((S,S,3),'f4');ok=np.zeros((S,S),bool)
for t in ni:
    a=nuv[t]*S-.5;x0,y0=np.maximum(np.floor(a.min(0)).astype(int)-1,0);x1,y1=np.minimum(np.ceil(a.max(0)).astype(int)+1,S-1);X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));d=(a[1,0]-a[0,0])*(a[2,1]-a[0,1])-(a[2,0]-a[0,0])*(a[1,1]-a[0,1])
    if abs(d)<1e-9:continue
    w1=((X-a[0,0])*(a[2,1]-a[0,1])-(a[2,0]-a[0,0])*(Y-a[0,1]))/d;w2=((a[1,0]-a[0,0])*(Y-a[0,1])-(X-a[0,0])*(a[1,1]-a[0,1]))/d;w0=1-w1-w2;m=(w0>-.02)&(w1>-.02)&(w2>-.02)
    if m.any():pos[Y[m],X[m]]=w0[m,None]*VN[t[0]]+w1[m,None]*VN[t[1]]+w2[m,None]*VN[t[2]];ok[Y[m],X[m]]=True
d,k=kd.query(pos[ok],k=4,workers=-1);w=1/(d+1e-5)**2;tex=np.zeros((S,S,3),'f4');tex[ok]=(col[k]*w[...,None]).sum(1)/w.sum(1)[:,None]
from scipy import ndimage as nd
ix=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True);tex=tex[ix[0],ix[1]];Image.fromarray(tex.clip(0,255).astype('uint8')).save('ruiva_tex.jpg',quality=90);print('cobertura',ok.mean())
kv=cKDTree(P);_,kk=kv.query(VN,workers=-1);nj=len(j['skins'][0]['joints']);D=np.zeros((len(V2),nj),'f4');_,k2=kv.query(V2,workers=-1)
for z in range(4):np.add.at(D,(np.arange(len(V2)),J[k2,z]),W[k2,z])
import scipy.sparse as sp
e=np.vstack([F2[:,[0,1]],F2[:,[1,2]],F2[:,[2,0]]]);G=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(V2),)*2).tocsr();G.data[:]=1;G=sp.diags(1/np.maximum(np.asarray(G.sum(1)).ravel(),1))@G
nm=[j['nodes'][q]['name'] for q in j['skins'][0]['joints']];ih=nm.index('Head')
ibm0=acc(j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);jp=np.linalg.inv(ibm0)[:,:3,3];print('ossos mao',[(x,jp[q].round(3).tolist()) for q,x in enumerate(nm) if x.startswith('Left') and any(z in x for z in('Thumb','Pinky','Hand','Index'))]);print('neck',jp[nm.index('Neck')],'head',jp[ih],'jaw',jp[nm.index('Jaw')],'chest',jp[nm.index('UpperChest')])
D[:,ih]+=D[:,nm.index('Jaw')];D[:,nm.index('Jaw')]=0
# cabeça e cabelo: rígidos acima do pescoço; mãos: menos suavização
D0=D.copy()
for _ in range(10):D=.5*D+.5*(G@D)
mao=np.array([any(s in x for s in('Thumb','Index','Middle','Ring','Pinky','Hand')) for x in nm]);f=np.clip(D0[:,mao].sum(1),0,1)[:,None];D1=D0.copy()
for _ in range(2):D1=.5*D1+.5*(G@D1)
D=D*(1-f)+D1*f
# rosto: tudo acima do queixo segue só a cabeça
fr=np.clip((V2[:,2]-.02)/.06,0,1);y1=.988-.066*fr;y0=y1-(.045-.033*fr);u=np.clip((V2[:,1]-y0)/(y1-y0),0,1);u=(u*u*(3-2*u)*(np.abs(V2[:,0])<.25))[:,None];H=np.zeros_like(D);H[:,ih]=1;D=D*(1-u)+H*u
# mãos: peso pela distância a cada osso da própria mão (o original prendia a ponta do polegar no lugar errado)
for lado in('Left','Right'):
    sg=1 if jp[nm.index(lado+'Hand'),0]>0 else -1;vv=np.where((sg*V2[:,0]>.432)|((sg*V2[:,0]>.405)&(V2[:,1]>.88)))[0];sgs=[]
    for d in('Thumb','Index','Middle','Ring','Pinky'):
        ks=[nm.index(lado+d+k) for k in('1','2','3','Tip')]
        for a in range(3):sgs.append((ks[a],jp[ks[a]],jp[ks[a+1]]))
        sgs.append((nm.index(lado+'Hand'),jp[nm.index(lado+'Hand')],jp[ks[0]]))
    X=V2[vv];H2=np.zeros((len(vv),nj),'f4')
    for q,a,b2 in sgs:
        ab=b2-a;t=np.clip(((X-a)@ab)/max(ab@ab,1e-9),0,1);dd=np.linalg.norm(X-a-t[:,None]*ab,axis=1)+1e-4;H2[:,q]=np.maximum(H2[:,q],dd**-6)
    H2/=H2.sum(1,keepdims=True);g2=np.where(X[:,1]>.88,1,np.clip((sg*X[:,0]-.432)/.014,0,1))[:,None];D[vv]=D[vv]*(1-g2)+H2*g2
print('vert por osso da mao',{x:int((D0.argmax(1)==q).sum()) for q,x in enumerate(nm) if x.startswith('Left') and mao[q]});o=np.argsort(-D,1)[:,:4];w=np.take_along_axis(D,o,1);w/=w.sum(1,keepdims=True)
fn=np.cross(V2[F2[:,1]]-V2[F2[:,0]],V2[F2[:,2]]-V2[F2[:,0]]);N=np.zeros_like(V2)
for z in range(3):np.add.at(N,F2[:,z],fn)
N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
np.savez('ruiva.npz',P=VN,N=N[vm],UV=nuv,I=ni,J=o[vm],W=w[vm])
# monta o glb com o mesmo esqueleto
ibm=acc(j['skins'][0]['inverseBindMatrices']).astype('<f4');bins=[];vs=[];ac=[]
def add(a,ct,ty,mm=False):
    d=a.tobytes();of=sum(map(len,bins));bins.append(d+b'\0'*(-len(d)%4));vs.append({'buffer':0,'byteOffset':of,'byteLength':len(d)});z={'bufferView':len(vs)-1,'componentType':ct,'count':len(a),'type':ty}
    if mm:z['min']=a.min(0).tolist();z['max']=a.max(0).tolist()
    ac.append(z);return len(ac)-1
at={'POSITION':add(VN.astype('<f4'),5126,'VEC3',True),'NORMAL':add(N[vm].astype('<f4'),5126,'VEC3'),'TEXCOORD_0':add(nuv.astype('<f4'),5126,'VEC2'),'JOINTS_0':add(o[vm].astype('<u2'),5123,'VEC4'),'WEIGHTS_0':add(w[vm].astype('<f4'),5126,'VEC4')};ii=add(ni.reshape(-1).astype('<u4'),5125,'SCALAR');ib=add(ibm,5126,'MAT4')
t=open('ruiva_tex.jpg','rb').read();of=sum(map(len,bins));bins.append(t+b'\0'*(-len(t)%4));vs.append({'buffer':0,'byteOffset':of,'byteLength':len(t)})
g={'asset':{'version':'2.0'},'scene':0,'scenes':j['scenes'],'nodes':j['nodes'],'skins':[{**j['skins'][0],'inverseBindMatrices':ib}],'meshes':[{'name':'Ruiva','primitives':[{'attributes':at,'indices':ii,'material':0}]}],'materials':[{'name':'Ruiva','pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.85}}],'textures':[{'source':0}],'images':[{'bufferView':len(vs)-1,'mimeType':'image/jpeg'}],'accessors':ac,'bufferViews':vs,'buffers':[{'byteLength':sum(map(len,bins))}]}
js=json.dumps(g).encode();js+=b' '*(-len(js)%4);bb=b''.join(bins);open('4s.glb','wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(bb))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(bb),b'BIN\0')+bb);print('ok')
