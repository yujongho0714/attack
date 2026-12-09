import bpy,sys,math,json,os
from mathutils import Matrix,Quaternion
A=json.loads(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=A['vrm'])
for o in list(bpy.data.objects):
  if o.name.startswith('Icosphere'): bpy.data.objects.remove(o)
T=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
# source armature + action
with bpy.data.libraries.load(A['src']) as (df,dt): dt.objects=['human_female'];dt.actions=['human_female_'+A['act']]
S=dt.objects[0];bpy.context.scene.collection.objects.link(S);act=dt.actions[0];S.rotation_euler[2]=math.pi;bpy.context.view_layer.update()
# drop scale keys
for ly in act.layers:
  for st in ly.strips:
    for cb in st.channelbags:
      for fc in list(cb.fcurves):
        if fc.data_path.endswith('.scale'): cb.fcurves.remove(fc)
S.animation_data_create();S.animation_data.action=act
try:
  if act.slots: S.animation_data.action_slot=act.slots[0]
except Exception: pass
W=None
if A.get('weapon'):
  with bpy.data.libraries.load(A['weapon']) as (wf,wt): wt.objects=[n for n in wf.objects]
  W=[o for o in wt.objects if o.type=='MESH'][0];bpy.context.scene.collection.objects.link(W)
  W.rotation_mode='QUATERNION'
  tp=A.get('wtex')
  for m in W.data.materials:
    nt=m.node_tree;nt.nodes.clear();em=nt.nodes.new('ShaderNodeEmission');out=nt.nodes.new('ShaderNodeOutputMaterial');nt.links.new(em.outputs[0],out.inputs[0])
    if tp:
      ti=nt.nodes.new('ShaderNodeTexImage');ti.image=bpy.data.images.load(tp);ti.interpolation='Closest';nt.links.new(ti.outputs[0],em.inputs[0])
  WQ=Quaternion((1,0,0),math.radians(A.get('wrx',-90)))   # sword +Z -> bone +Y
MAP=[('pelvis','J_Bip_C_Hips'),('torso','J_Bip_C_Spine'),('head','J_Bip_C_Head'),
 ('shoulder_L','J_Bip_L_Shoulder'),('arm_upper_L','J_Bip_L_UpperArm'),('arm_lower_L','J_Bip_L_LowerArm'),('palm_L','J_Bip_L_Hand'),
 ('shoulder_R','J_Bip_R_Shoulder'),('arm_upper_R','J_Bip_R_UpperArm'),('arm_lower_R','J_Bip_R_LowerArm'),('palm_R','J_Bip_R_Hand'),
 ('leg_upper_L','J_Bip_L_UpperLeg'),('leg_lower_L','J_Bip_L_LowerLeg'),('foot_L','J_Bip_L_Foot'),
 ('leg_upper_R','J_Bip_R_UpperLeg'),('leg_lower_R','J_Bip_R_LowerLeg'),('foot_R','J_Bip_R_Foot')]
sc=bpy.context.scene
def wmat(o,b,rest=False):
  bb=o.data.bones[b] if rest else o.pose.bones[b]
  m=bb.matrix_local if rest else bb.matrix
  return o.matrix_world@m
srest={s:wmat(S,s,True).to_quaternion() for s,_ in MAP};trest={t:wmat(T,t,True).to_quaternion() for _,t in MAP}
hipS=wmat(S,'pelvis',True).to_translation().z;hipT=wmat(T,'J_Bip_C_Hips',True).to_translation().z;k=hipT/hipS
hrest=wmat(S,'pelvis',True).to_translation();trest_loc=wmat(T,'J_Bip_C_Hips',True).to_translation()
for pb in T.pose.bones: pb.rotation_mode='QUATERNION'
def pose_frame(f):
  sc.frame_set(f);bpy.context.view_layer.update()
  for s,t in MAP:
    q=wmat(S,s).to_quaternion()@srest[s].inverted()       # world delta
    tq=q@trest[t]
    aa=A.get('armdown',0)
    if t=='J_Bip_L_UpperArm': tq=Quaternion((0,1,0),math.radians(-aa))@tq
    if t=='J_Bip_R_UpperArm': tq=Quaternion((0,1,0),math.radians(aa))@tq
    pb=T.pose.bones[t];cur=wmat(T,t)
    loc=cur.to_translation()
    if t=='J_Bip_C_Hips': loc=trest_loc+(wmat(S,s).to_translation()-hrest)*k
    M=Matrix.Translation(loc)@tq.to_matrix().to_4x4()
    pb.matrix=T.matrix_world.inverted()@M
    bpy.context.view_layer.update()
  if W:
    Sh=wmat(S,'palm_R');Sw=wmat(S,'wep_pos_R');Th=wmat(T,'J_Bip_R_Hand')
    R=Th.to_quaternion()@Sh.to_quaternion().inverted()
    W.location=Th.to_translation()+ (R@(Sw.to_translation()-Sh.to_translation()))*k
    W.rotation_quaternion=R@Sw.to_quaternion()@WQ
    W.scale=(A.get('wscale',.24),)*3
  hs=A.get('head',1.0);T.pose.bones['J_Bip_C_Head'].scale=(hs,hs,hs)
  for b,v in A.get('bs',{}).items(): T.pose.bones[b].scale=(1,v,1)
  bpy.context.view_layer.update()
S.hide_render=True
for o in S.children: o.hide_render=True
sc.render.engine='CYCLES';sc.cycles.samples=A.get('spp',1);sc.cycles.use_denoising=False;sc.render.filter_size=A.get('filt',0.01)
sc.render.film_transparent=True;sc.view_settings.view_transform='Standard';sc.render.resolution_x=sc.render.resolution_y=A['res'];sc.render.image_settings.file_format='PNG'
cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=A['ortho'];co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co
f0,f1=act.frame_range;N=A['n'];el=math.radians(A['elev']);H=A['ch']
frames=[int(round(f0+(f1-f0)*i/N)) for i in range(N)]
for di,az in enumerate(A['dirs']):
  a=math.radians(az);dist=10
  co.location=(dist*math.sin(a)*math.cos(el),-dist*math.cos(a)*math.cos(el),H+dist*math.sin(el));co.rotation_euler=(math.pi/2-el,0,a)
  for i,f in enumerate(frames):
    pose_frame(f)
    sc.render.filepath=os.path.join(A['out'],'d%d_f%02d.png'%(di,i));bpy.ops.render.render(write_still=True)
