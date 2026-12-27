"""Blender background script. Game coordinates are X, height, forward."""
import bpy, math, os
from math import sin,cos,pi
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
mats={}
for name,h in dict(Leaf='87ad48',Fir='175344',Moss='39835b',Oak='482425',Stone='827a83',Snow='e9fcff',Indigo='182338',Silk='106570',Ink='090d19',Brass='de9a36',Edge='ffda83',
    Parchment='f5de9b',Calfskin='80321e',Fire='ff5021',Ice='89deff',Scale='972c22',Rune='63fff1').items():
    m=bpy.data.materials.new(name)
    m.diffuse_color=tuple((int(h[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
    m.metallic=.55 if name in ('Brass','Edge') else .04
    m.roughness=.42 if m.metallic>.1 else .82
    m.use_backface_culling=False
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=m.diffuse_color
    shader.inputs['Metallic'].default_value=m.metallic
    shader.inputs['Roughness'].default_value=m.roughness
    mats[name]=m
parts={}
def xyz(p):return (p[0],-p[2],p[1])
def add(o,mat):
    o.data.materials.append(mats[mat])
    parts.setdefault(group,[]).append(o)
def box(p,d,mat,tilt=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=xyz(p))
    o=bpy.context.object;o.scale=(d[0],d[2],d[1]);o.rotation_euler.z=tilt
    add(o,mat)
def rod(a,b,r,s,mat,n=8):
    from mathutils import Vector
    a,b=Vector(xyz(a)),Vector(xyz(b))
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=s,depth=(b-a).length,location=(a+b)/2)
    o=bpy.context.object;o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler()
    add(o,mat)
def surface(v,f,mat):
    mesh=bpy.data.meshes.new(group)
    mesh.from_pydata([xyz(p) for p in v],[],f)
    o=bpy.data.objects.new(group,mesh);bpy.context.collection.objects.link(o);add(o,mat)
def oval(rows,mat,n=12):
    v=[(x+w*sin(2*pi*i/n),y,z+d*cos(2*pi*i/n)) for y,x,z,w,d in rows for i in range(n)]
    f=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(rows)-1) for i in range(n)]
    f+=[tuple(reversed(range(n))),tuple(range(len(v)-n,len(v)))]
    surface(v,f,mat)
def diamond(x,y,z,w,h,mat):
    surface([(x-w,y,z),(x,y+h,z),(x+w,y,z),(x,y-h,z),(x,y,z-.045),(x,y,z+.045)],
        [(i,(i+1)%4,4) for i in range(4)]+[((i+1)%4,i,5) for i in range(4)],mat)


group='Wing'
# Sweep each flight feather from the shoulder to a faceted luminous tip.
for row in range(2):
    for i in range(10):
        a=.65-i*.121
        length=(3.22-.113*i)*(1-row*.37)
        x,y,z=.18+.07*i,.04*i,row*.12+.008*i
        def feather(u,w,d=0):
            return (x+length*u*cos(a)-w*sin(a), y+length*u*sin(a)+w*cos(a)-.29*u*u,z+d-.22*u)
        v=[feather(0,0),feather(.48,.16),feather(.82,.084),feather(1,0),feather(.63,-.13),feather(.35,-.11),feather(.55,0,.097)]
        surface(v,[(i,(i+1)%6,6) for i in range(6)],'Parchment' if row else ('Snow' if i%2 else 'Edge'))
        rod(feather(.15,0,.05),feather(.94,0,.04),.024,.006,'Brass',5)
rod((0,0,0),(.93,.49,.21),.16,.11,'Brass')
rod((.93,.49,.21),(1.72,.87,.09),.12,.01,'Edge')
diamond(.56,.28,.26,.23,.33,'Silk')
diamond(.56,.28,.31,.11,.21,'Rune')
group='Horn'
for sign in [-1,1]:
    nodes=[(.32,1.96,0),(.63,2.24,-.11),(.81,2.54,-.22),(.73,2.86,-.25),(.48,3.04,-.19)]
    for i in range(4):
        x,y,z=nodes[i];u,v,w=nodes[i+1]
        rod((x*sign,y,z),(u*sign,v,w),.21-i*.048,.15-i*.049,'Scale' if i<2 else 'Ink')
        rod((x*sign,y,z),((x*.8+u*.2)*sign,y*.8+v*.2,z*.8+w*.2),.22-i*.048,.2-i*.048,'Fire')
group='Crate'
box((0,.6,0),(1.2,1.2,1.2),'Calfskin')
for i in [-1,1]:
    for j in [-1,1]:
        box((i*.55,.6,j*.55),(.19,1.28,.19),'Oak')
        box((0,.6+i*.52,j*.61),(1.25,.13,.1),'Brass')
    rod((-.52,.11,i*.63),(.52,1.09,i*.63),.092,.092,'Oak',4)
for name,objs in parts.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    if len(objs)>1:bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    if name=='Ledger':
        objs[0].location.y=.148
        bpy.ops.object.transform_apply(location=True,rotation=False,scale=False)
    objs[0].name='Ascension'+name
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[1]/'assets/models/ascension.glb'),export_format='GLB',export_animations=False)
