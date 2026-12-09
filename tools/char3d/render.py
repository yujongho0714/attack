import bpy,sys,math,json,os
A=json.loads(sys.argv[-1])
bpy.ops.wm.open_mainfile(filepath=A['blend'])
sex=A['sex'];arm=bpy.data.objects['human_'+sex]
keep=set('human_%s_%s'%(sex,p) for p in A['parts'])
for o in list(bpy.data.objects):
  if o.type=='LIGHT' or (o.type=='MESH' and o.name not in keep): bpy.data.objects.remove(o)
for c in bpy.data.collections: c.hide_render=False;c.hide_viewport=False
bpy.context.scene.frame_set(0)
for o in bpy.data.objects:
  if o.type=='MESH':
    print('VG',o.name,len(o.vertex_groups))
    mw=o.matrix_world.copy()
    if len(o.vertex_groups)==0:
      o.parent=arm;o.parent_type='BONE';o.parent_bone='head';bpy.context.view_layer.update();o.matrix_world=mw
    elif not any(m.type=='ARMATURE' for m in o.modifiers):
      m=o.modifiers.new('arm','ARMATURE');m.object=arm
# toon emission materials
L=(0.45,-0.75,0.6)
for m in bpy.data.materials:
  if not m.use_nodes:continue
  nt=m.node_tree;pb=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED']
  if not pb:continue
  df=[n for n in nt.nodes if n.type=='BSDF_DIFFUSE'];base=tuple((df[0].inputs['Color'] if df else pb[0].inputs['Base Color']).default_value);print('COL',m.name,[round(x,2) for x in base])
  nt.nodes.clear();g=nt.nodes.new('ShaderNodeNewGeometry');d=nt.nodes.new('ShaderNodeVectorMath');d.operation='DOT_PRODUCT';d.inputs[1].default_value=L
  r=nt.nodes.new('ShaderNodeValToRGB');cr=r.color_ramp;cr.interpolation='CONSTANT'
  cr.elements[0].position=0;cr.elements[0].color=(.62,.6,.75,1);cr.elements[1].position=.2;cr.elements[1].color=(.8,.8,.85,1);e=cr.elements.new(.6);e.color=(1.25,1.22,1.18,1)
  mp=nt.nodes.new('ShaderNodeMapRange');mp.inputs[1].default_value=-1;mp.inputs[2].default_value=1
  mx=nt.nodes.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1;mx.inputs[6].default_value=base
  tn=m.name.replace('mat_','tex_').replace('_skirt','');tp=os.path.join(os.path.dirname(A['blend']),'textures',tn+'.png')
  if os.path.exists(tp):
    ti=nt.nodes.new('ShaderNodeTexImage');ti.image=bpy.data.images.load(tp);ti.interpolation='Closest';nt.links.new(ti.outputs['Color'],mx.inputs[6])
  else: print('NOTEX',m.name)
  em=nt.nodes.new('ShaderNodeEmission');out=nt.nodes.new('ShaderNodeOutputMaterial')
  nt.links.new(g.outputs['Normal'],d.inputs[0]);nt.links.new(d.outputs['Value'],mp.inputs[0]);nt.links.new(mp.outputs[0],r.inputs[0]);nt.links.new(r.outputs[0],mx.inputs[7]);nt.links.new(mx.outputs[2],em.inputs[0]);nt.links.new(em.outputs[0],out.inputs[0])
# head scale
rm=0
for ac in bpy.data.actions:
  try:
    for ly in ac.layers:
      for st in ly.strips:
        for cb in st.channelbags:
          for fc in list(cb.fcurves):
            if fc.data_path.endswith('.scale'): cb.fcurves.remove(fc);rm+=1
  except Exception as ex: print('FCERR',ex)
print('REMOVED',rm)
pb=arm.pose.bones['head'];pb.scale=(A['head'],)*3
for bn,sy in A.get('bs',{}).items(): arm.pose.bones[bn].scale=(1,sy,1)
for bn,sy in A.get('bsc',{}).items(): arm.pose.bones[bn].scale=(sy,sy,sy)
act=bpy.data.actions['human_%s_%s'%(sex,A['act'])];arm.animation_data_create();arm.animation_data.action=act
try:
  sl=arm.animation_data.action_slot
  if sl is None and act.slots: arm.animation_data.action_slot=act.slots[0]
except Exception as ex: pass
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=1;sc.cycles.use_denoising=False;sc.render.filter_size=0.01
sc.render.film_transparent=True;sc.view_settings.view_transform='Standard';sc.render.resolution_x=sc.render.resolution_y=A['res'];sc.render.image_settings.file_format='PNG'
cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=A['ortho'];co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co
f0,f1=act.frame_range;N=A['n'];el=math.radians(A['elev']);H=A['ch']
for di,az in enumerate(A['dirs']):
  a=math.radians(az);dist=10
  co.location=(dist*math.sin(a)*math.cos(el),-dist*math.cos(a)*math.cos(el),H+dist*math.sin(el))
  co.rotation_euler=(math.pi/2-el,0,a)
  for i in range(N):
    sc.frame_set(int(round(f0+(f1-f0)*i/N)))
    pb.scale=(A['head'],)*3
    for bn,sy in A.get('bs',{}).items(): arm.pose.bones[bn].scale=(1,sy,1)
    for bn,sy in A.get('bsc',{}).items(): arm.pose.bones[bn].scale=(sy,sy,sy)
    bpy.context.view_layer.update()
    sc.render.filepath=os.path.join(A['out'],'d%d_f%02d.png'%(di,i));bpy.ops.render.render(write_still=True)
