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

for group in ['Pine','Birch']:
    pine=group=='Pine'
    rod((0,-.25,0),(0,4,0),.24,.09,'Oak' if pine else 'Snow')
    for i in range(5):
        a=i*2.4
        x,z=cos(a)*.78,sin(a)*.78
        h=2+i*.55
        rod((0,h-1,0),(x,h, z),.105,.035,'Oak')
        if pine:
            r=1.65-i*.23
            oval([(h-.45,x*.2,z*.2,r*.74,r*.74),(h,x*.15,z*.15,r,r),(h+1.6,0,0,.03,.03)],'Fir' if i<2 else 'Moss',9)
        else:
            oval([(h-.36,x,z,.5,.5),(h+.35,x,z,1.31,1.18),(h+1.28,x,z,.85,.82),(h+1.58,x,z,.25,.25)],'Moss' if i<2 else 'Leaf',7)
group='House'
box((0,1.4,0),(7,3.8,5),'Parchment')
for y in [0,.45,2.95,3.3]:box((0,y,0),(7.35,.22,5.3),'Oak')
for x in [-3.45,-1,1,3.45]:
    for z in [-2.51,2.51]:box((x,1.6,z),(.23,3.5,.25),'Oak')
for z in [-2.54,2.54]:
    for x in [-2.25,2.25]:
        box((x,1.7,z),(1.54,1.64,.15),'Calfskin')
        box((x,1.7,z),(1.25,1.32,.19),'Edge')
        box((x,1.7,z),(.1,1.45,.21),'Oak')
        box((x,1.7,z),(1.43,.11,.21),'Oak')
box((0,1.2,2.6),(1.78,2.55,.18),'Calfskin')
diamond(0,1.68,2.71,.25,.38,'Brass')
for group in ['Rus','North','Sun']:
    if group=='Sun':
        box((0,3.57,0),(7.6,.41,5.5),'Silk')
        oval([(3.7,0,0,2,2),(4.5,0,0,2.3,2.3),(5.5,0,0,1.65,1.65),(6.6,0,0,.07,.07)],'Brass')
        continue
    h=6 if group=='Rus' else 8
    for k in [-1,1]:
        surface([(k*4,3.12,-3),(k*4,3.12,3),(0,h,3),(0,h,-3)],[(0,1,2,3) if k<0 else (3,2,1,0)],'Scale' if h==6 else 'Snow')
        surface([(-4,3.1,k*2.62),(4,3.1,k*2.62),(0,h,k*2.62)],[(0,1,2) if k>0 else (2,1,0)],'Calfskin' if h==6 else 'Indigo')
        for z in [-3,3]:rod((k*4,3.1,z),(-k*.35,h+.35,z),.14,.12,'Oak')
    diamond(0,4.35,2.7,.52,.73,'Edge' if h==6 else 'Ice')
    box((2,4,0),(.72,3,.75),'Stone')
for group in ['Shop','Inn']:
    for i in range(9):box(((i-4)*.64,2.89,3.41),(.64,.21,1.69),'Parchment' if i%2 else ('Silk' if group=='Shop' else 'Scale'))
    for k in [-1,1]:box((k*2.8,1.49,4.12),(.14,3,.14),'Oak')
group='Room'
for i in range(16):box((0,0,i*.5-4),(10,.17,.48),'Calfskin')
box((0,2,-4),(10,4,.3),'Parchment')
for x in range(-5,6,2):box((x,2,-3.8),(.24,4,.29),'Oak')
for x in [-5,5]:box((x,1.42,0),(.2,3,8),'Calfskin')
box((0,1.5,-3.48),(2.3,3,.94),'Stone')
box((0,1,-2.98),(1.71,1.82,.12),'Ink')
for i in range(-2,3):rod((i*.28,.14,-2.81),(i*.27,1.52-abs(i)*.29,-2.82),.24,0,'Fire' if i%2 else 'Edge')
group='Table'
box((0,1,0),(3,.22,1.55),'Oak')
for x in [-1,1]:
    for z in [-.5,.5]:box((x,.54,z),(.19,1,.19),'Oak')
    rod((x,1.1,0),(x,1.56,0),.15,.22,'Brass')
group='Shelf'
for i in range(3):
    box((0,.6+i,-.1),(3,.13,.8),'Oak')
    for j in range(6):rod((j*.44-1,.69+i,0),(j*.44-1,1.14+i,0),.2,.09,['Silk','Scale','Brass'][(i+j)%3])
group='Bed'
box((0,.48,0),(2,.9,3.7),'Oak')
box((0,.95,0),(1.91,.27,3.5),'Silk')
box((0,1.17,-1),(1.6,.24,.89),'Snow')
group='Chest'
box((0,.57,0),(2,1,.98),'Calfskin')
for x in [-.8,0,.8]:box((x,.58,0),(.13,1.05,1.02),'Brass')
group='Hat'
rod((0,0,0),(0,.1,0),.49,.42,'Calfskin')
rod((0,.07,0),(0,.44,0),.31,.24,'Moss')
rod((0,.09,0),(0,.18,0),.33,.32,'Brass')
group='Helm'
oval([(-.18,0,0,.39,.39),(.08,0,0,.43,.42),(.31,0,0,.32,.34),(.44,0,0,.03,.03)],'Indigo')
rod((0,-.12,0),(0,-.05,0),.435,.44,'Edge')
rod((0,.41,0),(0,.66,-.23),.08,.16,'Scale')
group='Cape'
oval([(-.61,0,-.23,.47,.21),(.31,0,-.13,.37,.22),(.44,0,-.07,.2,.16)],'Silk')
oval([(.24,0,0,.46,.31),(.37,0,0,.41,.29),(.45,0,0,.19,.19)],'Scale')
diamond(0,.29,.32,.1,.11,'Edge')
group='Shield'
box((0,0,0),(.75,.91,.17),'Indigo')
diamond(0,0,.11,.32,.44,'Edge')
group='Horns'
for k in [-1,1]:rod((k*.18,0,0),(k*.52,.51,-.1),.14,.01,'Parchment')
group='Bridge'
for i in range(-8,9):box((0,-.1,i*.48),(3,.2,.46),'Calfskin')
for x in [-1.46,1.46]:
    for i in range(-2,3):box((x,.32,2*i),(.21,1.57,.21),'Oak')
    box((x,.96,0),(.14,.11,8.2),'Brass')
for name,objs in parts.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    if len(objs)>1:bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    if name=='Ledger':
        objs[0].location.y=.148
        bpy.ops.object.transform_apply(location=True,rotation=False,scale=False)
    objs[0].name='Town'+name
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[1]/'assets/models/towns.glb'),export_format='GLB',export_animations=False)
