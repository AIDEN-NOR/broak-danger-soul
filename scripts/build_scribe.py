"""Blender background script. Game coordinates are X, height, forward."""
import bpy, math, os
from math import sin,cos,pi
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
mats={}
for name,h in dict(Indigo='182338',Silk='106570',Ink='090d19',Brass='de9a36',Edge='ffda83',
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
group='Cowl'
oval([(-.09,0,0,.43,.38),(.14,0,-.02,.58,.52),(.59,0,-.04,.55,.49),(.82,0,-.06,.39,.39),(1,.08,-.14,.11,.14),(1.04,.1,-.2,.01,.01)],'Indigo')
oval([(.015,0,.31,.24,.1),(.26,0,.38,.43,.18),(.55,0,.35,.38,.19),(.72,0,.34,.06,.09)],'Ink')
for sign in [-1,1]:
    rod((0,.74,.46),(.4*sign,.52,.45),.035,.029,'Brass')
    rod((.4*sign,.52,.45),(.45*sign,.16,.395),.029,.015,'Brass')
    rod((.12*sign,.35,.559),(.26*sign,.405,.534),.024,.012,'Rune')
    rod((0,.77,-.52),(.48*sign,.46,-.42),.022,.025,'Brass')
    rod((.48*sign,.46,-.42),(0,.14,-.60),.022,.021,'Brass')
diamond(0,.47,-.56,.116,.19,'Brass')
diamond(0,.47,-.59,.055,.118,'Rune')
diamond(0,.73,.47,.08,.117,'Edge')
# Asymmetric split feather of the chronicler
rod((.39,.38,0),(.89,1.3,-.17),.029,.006,'Edge')
for i in range(6):
    x=.47+i*.062;y=.53+i*.116
    for side in (-1,1):
        a=(x,y,-.04-i*.02)
        b=(x+.065,y+.125,a[2]-.022)
        c=(x+.105+side*.135*(1-i*.09),y+.19-side*.085,a[2]-.072)
        surface([a,b,c],[(0,1,2)],'Parchment' if side<0 else 'Brass')
group='Coat'
oval([(.33,0,0,.47,.39),(.67,0,0,.37,.38),(1.12,0,0,.43,.33),(1.21,0,0,.31,.28)],'Indigo')
oval([(.65,0,0,.425,.399),(.78,0,0,.41,.388)],'Calfskin')
oval([(1.04,0,0,.46,.39),(1.17,0,0,.56,.45),(1.31,0,0,.49,.43)],'Silk')
diamond(0,1.09,.403,.1,.136,'Edge')
group='Ledger'
box((.36,.63,-.389),(.32,.435,.115),'Parchment')
for z in [-.461,-.317]:box((.36,.63,z),(.36,.48,.034),'Calfskin')
box((.205,.63,-.395),(.054,.48,.177),'Brass')
for y in [.43,.83]: box((.36,y,-.49),(.35,.028,.023),'Edge')
diamond(.36,.64,-.49,.093,.139,'Edge')
diamond(.36,.64,-.523,.04,.074,'Rune')
group='Mantle'
for j in range(14):
    v=[]
    for i in range(13):
        t=i/12
        for k in (j,j+1):
            u=k/7-1
            v.append((-.095*t+u*(.42+.14*t),1.16-t*(1.04-.16*abs(u)), -.37-.17*t+.154*u*u+.035*sin(11*u+t)))
    surface(v,[(i,i+1,i+3,i+2) for i in range(0,24,2)],'Brass' if j in [0,13] else 'Silk')
group='Seal'
for i in range(5):diamond(-.07,.94-i*.125,-.54-i*.018,.047,.061,'Edge')
group='Gauntlet'
rod((0,-.02,0),(0,.28,0),.147,.119,'Ink')
for i in range(5):
    ang=2*pi*i/5
    def mark(y,a):return (.15*cos(a),y,.15*sin(a))
    rod(mark(.01,ang),mark(.14,ang+.42),.016,.01,'Fire',5)
    rod(mark(.14,ang+.42),mark(.265,ang+.12),.012,.006,'Fire',5)
for y in [0,.265]:rod((0,y,0),(0,y+.024,0),.152,.152,'Brass')
group='Sword'
rod((0,-.22,0),(0,.2,0),.044,.045,'Calfskin')
box((0,.176,0),(.46,.065,.09),'Brass')
rod((0,.2,0),(0,1.08,0),.115,.075,'Ice',4)
rod((0,1.08,0),(0,1.36,0),.075,0,'Ice',4)
diamond(0,.18,.065,.075,.088,'Rune')
group='Axe'
rod((0,-.3,0),(0,.87,0),.036,.051,'Calfskin')
for k in [-1,1]:
    box((k*.185,.668,0),(.27,.295,.088),'Indigo')
    box((k*.32,.668,0),(.065,.41,.098),'Edge')
rod((0,.47,0),(0,.88,0),.081,.084,'Brass')
group='Grimoire'
box((0,.31,0),(.41,.5,.11),'Parchment')
for z in [-.068,.068]:
    box((0,.31,z),(.46,.54,.035),'Indigo')
    diamond(0,.31,z*1.35,.122,.18,'Brass')
    diamond(0,.31,z*1.99,.052,.09,'Rune')
group='Pen'
rod((0,-.52,0),(0,.73,0),.032,.043,'Calfskin')
rod((0,.69,0),(0,.83,0),.09,.125,'Brass')
diamond(0,.98,0,.145,.255,'Rune')
for k in [-1,1]:rod((0,.73,0),(.207*k,1.19,0),.055,.006,'Edge')
for group,mat in [('Frost','Ice'),('Drake','Scale'),('Sun','Brass')]:
    for k in [-1,1]:
        oval([(.91,k*.49,0,.2,.24),(1.15,k*.49,0,.263,.29),(1.26,k*.46,0,.16,.16)],mat,8)
        for i in range({'Drake':3,'Frost':2,'Sun':1}[group]):
            rod((k*.54,1.18,.15*(i-1)),(k*(.72+.05*i),1.46-i*.07,.15*(i-1)),.085,.006,'Edge' if group!='Frost' else 'Ice')
group='Dawn'
bpy.ops.mesh.primitive_torus_add(major_radius=.74,minor_radius=.025,major_segments=40,minor_segments=6,location=xyz((0,1.85,-.54)),rotation=(pi/2,0,0))
add(bpy.context.object,'Edge')
for i in range(13):
    a=pi*(i/12-.5)
    rod((.77*sin(a),1.85+.77*cos(a),-.54),(.99*sin(a),1.85+.99*cos(a),-.54),.046,0,'Edge')
group='Cinder'
for k in [-1,1]:
    rod((k*.38,1.74,0),(k*.78,2.12,-.1),.18,.11,'Scale')
    rod((k*.78,2.12,-.1),(k*.66,2.65,.14),.115,.003,'Fire')
for name,objs in parts.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    if len(objs)>1:bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    if name=='Ledger':
        objs[0].location.y=.148
        bpy.ops.object.transform_apply(location=True,rotation=False,scale=False)
    objs[0].name='Scribe'+name
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[1]/'assets/models/scribe.glb'),export_format='GLB',export_animations=False)
