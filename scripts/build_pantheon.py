"""Blender background script. Game coordinates are X, height, forward."""
import bpy, math, os
from math import sin,cos,pi
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
mats={}
for name,h in dict(Bark='55322c',Copper='b76632',Pale='aebccc',Skin='cc8658',Blue='213764',Aqua='31bea3',Night='172035',Leaf='87ad48',Fir='175344',Moss='39835b',Oak='482425',Stone='827a83',Snow='e9fcff',Indigo='182338',Silk='106570',Ink='090d19',Brass='de9a36',Edge='ffda83',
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


# The open end of the longhouse frames the roots behind the throne.
def orb(p,r,mat):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=xyz(p))
    o=bpy.context.object;o.scale=(r[0],r[2],r[1]);add(o,mat)
group='Hall'
box((0,-.34,0),(32,.78,38),'Stone')
for i in range(-9,10):box((0,.06,i*2),(31.6,.12,1.96),'Bark' if i%2 else 'Oak')
box((0,.137,2),(6,.035,34),'Blue')
for k in [-1,1]:
    box((2.84*k,.17,2),(.14,.04,34),'Brass')
    box((15.5*k,1.3,0),(.72,2.4,37),'Oak')
    for z in range(-18,19,6):
        x=14.9*k
        rod((x,0,z),(x,10,z),.85,.64,'Bark',10)
        rod((x,6.6,z),(k*11,10,z),.3,.32,'Copper')
        for y in [.6,1.3,8.5,9.7]:rod((x,y-.16,z),(x,y+.16,z),.96,.96,'Brass')
        box((x-k*.8,4.7,z),(.1,5,1.56),'Silk' if z%12 else 'Scale')
        rod((x-k*.89,3.8,z-.54),(x-k*.89,5.6,z+.54),.075,.075,'Edge')
        rod((x-k*.89,5.6,z-.54),(x-k*.89,3.8,z+.54),.075,.075,'Edge')
    for z in [-18,18]:
        x=k*6.8
        rod((x,0,z),(x,10,z),.78,.6,'Blue')
        for y in [.7,7.4,9.3]:rod((x,y-.19,z),(x,y+.19,z),.87,.93,'Brass')
        diamond(x,5,z+.78,.73,1.62,'Edge')
        diamond(x,5,z+.85,.46,1.14,'Silk')
        rod((x,7.1,z),(k*3,10,z),.21,.34,'Brass')
    box((k*14.8,10,0),(1.6,.8,39),'Copper')
for z in [-18,18]:box((0,10,z),(32,1,1.15),'Bark')
for z in range(-5,17,5):
    for k in [-1,1]:
        rod((0,.175,z),(k*1.35,.175,z+1.35),.048,.048,'Brass')
        rod((0,.175,z),(k*1.35,.175,z-1.35),.048,.048,'Brass')
group='Roof'
for k in [-1,1]:
    for j in range(9):
        x=k*(j*2+1);y=19-j*1.13
        box((x,y,0),(2.6,.54,41),'Night' if j%2 else 'Blue')
        bpy.context.object.rotation_euler.y=k*.514
    for z in [-20.5,20.5]:
        rod((k*18,9.4,z),(-k*2,21.1,z),.34,.32,'Brass')
        rod((k*17.9,9.4,z),(k*19,11,z),.36,.1,'Edge')
        rod((k*2,21,z),(k*2.7,22.9,z),.34,.045,'Edge')
        surface([(-15,10,z),(15,10,z),(0,19.5,z)],[(0,1,2) if z>0 else (2,1,0)],'Oak')
        for i in range(1,6):rod((k*i*2,10,z*1.01),(k*i*2,19.3-i*1.2,z*1.01),.11,.1,'Copper')
    box((k*17.8,9.5,0),(.35,.5,42),'Brass')
rod((0,19.7,-21),(0,19.7,21),.34,.34,'Brass')
for z in [-21,21]:
    diamond(0,14.2,z,3.5,4.2,'Brass')
    diamond(0,14.2,z*1.005,3.1,3.8,'Silk')
    diamond(0,14.2,z*1.01,1.9,.78,'Edge')
    diamond(0,14.2,z*1.015,.34,.72,'Ink')

group='Tree'
import random
rng=random.Random(44)
for j in range(9):
    a=j*2*pi/9
    x,z=cos(a),sin(a)
    points=[(x*12,-.3,z*10),(x*6,1.2,z*6),(x*3,4,z*3),(x*2,11,z*2),(cos(a+.8)*3,18,sin(a+.8)*3),(x*10,24+rng.random()*4,z*9),(x*19,26+rng.random()*6,z*16)]
    radii=[.3,1.28,1.88,1.64,1.48,.93,.32]
    for i in range(6):
        rod(points[i],points[i+1],radii[i],radii[i+1],'Bark' if j%2 else 'Oak')
        if i>0:
            b,c=points[i],points[i+1]
            rod((b[0]+x*radii[i],b[1],b[2]+z*radii[i]),(c[0]+x*radii[i+1],c[1],c[2]+z*radii[i+1]),.096,.072,'Rune')
    for i in range(4):
        b=a+i*.19;r=12+i*3
        v=(r*cos(b),points[6][1]-i*.97,r*sin(b))
        rod(points[5],v,.54,.24,'Bark')
        orb(v,(7,3.2+rng.random()*2,6),['Moss','Aqua','Fir','Silk'][i])
        rod(v,(v[0],v[1]-8,v[2]),.055,.025,'Brass')
        diamond(v[0],v[1]-8,v[2],.22,.62,'Edge')
for i in range(6):
    a=i*1.047
    orb((8*cos(a),33+i%2*3,8*sin(a)),(10,6,9),'Moss' if i%2 else 'Aqua')
rod((0,0,0),(0,33,0),3.7,1.82,'Oak')

group='Throne'
for i in range(4):
    box((0,.25+i*.34,0),(10-i*1.5,.4,7-i*.78),'Blue' if i%2 else 'Brass')
box((0,2.25,0),(4.5,1.9,3.1),'Bark')
box((0,4.8,-1.56),(4.1,7,.6),'Blue')
for k in [-1,1]:
    box((k*2,3.48,.24),(.64,1.26,3.6),'Brass')
    rod((k*2.16,1.2,-1.5),(k*2.16,8.4,-1.5),.34,.24,'Brass')
    rod((k*2.16,8.4,-1.5),(k*2.8,10,-1.5),.46,.01,'Edge')
    for j in range(4):
        rod((0,7,-1.5),(k*(.35+j*.42),10.4-j*.49,-1.5),.24,.04,'Brass')
    diamond(k*2,3.5,2.08,.29,.49,'Rune')
group='Odin'
oval([(3,0,0,1.55,1.32),(4.9,0,0,1.36,.9),(5.5,0,0,1.83,.87),(5.89,0,0,.7,.66)],'Blue')
for k in [-1,1]:
    rod((k*.66,3.47,0),(k*1.07,3.26,1.9),.61,.62,'Indigo')
    rod((k*1.07,3.26,1.9),(k*1.12,1.58,2.15),.62,.45,'Oak')
    box((k*1.12,1.74,2.42),(1.04,.71,1.34),'Oak')
    rod((k*1.12,2.39,2),(k*1.12,2.57,2),.57,.57,'Brass')
    rod((k*1.4,5.27,0),(k*1.94,4.49,.34),.6,.48,'Silk')
    rod((k*1.94,4.49,.34),(k*1.99,4.33,1.66),.48,.33,'Brass')
    orb((k*2,4.36,1.8),(.38,.37,.45),'Skin')
    orb((k*1.48,5.48,0),(.8,.45,.95),'Brass')
    diamond(k*1.4,5.48,.94,.33,.32,'Rune')
    for j in range(4):rod((k*(.44+j*.34),5.87,.3),(k*(.69+j*.39),5.23,.77),.31,.08,'Pale')
    rod((k*.63,6.85,-.37),(k*.94,5.25,-.6),.42,.19,'Pale')
orb((0,6.63,0),(1.01,1.19,.96),'Skin')
for k in [-1,1]:
    rod((k*.11,6.83,.95),(k*.74,7.03,.62),.13,.09,'Snow')
    rod((k*.32,6.04,.81),(k*.72,4.43,1.06),.35,.046,'Pale')
    rod((k*.03,6.19,1),(k*.67,5.94,.97),.17,.09,'Snow')
    rod((k*.87,7.28,0),(k*1.58,8.6,-.38),.23,.012,'Edge')
oval([(3.73,0,1.32,.08,.08),(5.3,0,.94,.79,.43),(6,0,.63,.89,.53)],'Snow')
orb((0,6.42,.96),(.18,.32,.23),'Skin')
orb((-.41,6.64,.86),(.29,.26,.12),'Ink')
rod((-.55,6.74,.94),(-1,7.27,.28),.103,.09,'Ink')
orb((.42,6.66,.86),(.159,.102,.11),'Rune')
oval([(7.09,0,0,1.12,1.06),(7.41,0,0,1.02,1),(7.94,0,0,.46,.54),(8.32,0,0,.06,.05)],'Brass')
diamond(0,7.48,1.04,.28,.59,'Ice')
rod((2,1.1,1.89),(2,8.68,1.89),.092,.092,'Edge')
diamond(2,8.9,1.89,.34,1.1,'Rune')
group='Raven'
orb((0,.48,0),(.32,.43,.54),'Ink')
orb((0,.86,.27),(.29,.28,.28),'Night')
rod((0,.85,.47),(0,.79,.91),.15,.01,'Ink')
for k in [-1,1]:
    orb((k*.17,.92,.48),(.055,.058,.06),'Rune')
    rod((k*.28,.57,.11),(k*.23,.21,-.78),.2,.032,'Blue')
for group in ['Thor','Freya']:
    thor=group=='Thor'
    for k in [-1,1]:
        rod((k*.47,0,0),(k*.38,1.96,0),.32,.41,'Oak')
        rod((k*.86,3.22,0),(k*1.18,2.12,.34),.42,.29,'Brass')
        orb((k*1.18,2.12,.39),(.31,.36,.33),'Skin')
        rod((k*.48,4.28,-.04),(k*.67,2.94,-.44),.3,.15,'Copper' if thor else 'Edge')
    oval([(.21,0,0,1.07,.8) if not thor else (1.36,0,0,.93,.68),(2.38,0,0,.68,.59),(3.36,0,0,1.14,.63),(3.66,0,0,.55,.49)],'Scale' if thor else 'Silk')
    orb((0,4.09,0),(.61,.74,.58),'Skin')
    for k in [-1,1]:orb((k*.24,4.17,.535),(.081,.052,.054),'Ink')
    rod((0,4.47,0),(0,4.9,0),.68,.22,'Edge' if not thor else 'Stone')
    diamond(0,3.28,.67,.23,.36,'Edge')
    if thor:
        rod((0,3.99,.29),(0,3.11,.78),.51,.1,'Copper')
        rod((1.2,1.3,.47),(1.2,3.55,.47),.1,.1,'Oak')
        box((1.2,3.71,.47),(1.41,.84,.86),'Stone')
        diamond(1.2,3.71,.93,.31,.39,'Rune')
    else:
        for k in [-1,1]:rod((k*.49,4.48,0),(k*.95,5.22,0),.13,.004,'Edge')
        rod((-1.15,0,.48),(-1.15,4.57,.48),.073,.063,'Brass')
        diamond(-1.15,4.57,.48,.37,.62,'Rune')
group='Bell'
oval([(0,0,0,1.05,1.05),(.25,0,0,.85,.85),(.44,0,0,.68,.68),(1.24,0,0,.53,.53),(1.49,0,0,.08,.08)],'Brass')
rod((0,.18,0),(0,.28,0),.93,.89,'Edge')
for name,objs in parts.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    objs[0].name='Saga'+name
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[1]/'assets/models/pantheon.glb'),export_format='GLB',export_animations=False)
