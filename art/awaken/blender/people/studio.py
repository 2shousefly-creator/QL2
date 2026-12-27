# scene, light, camera, assembly of one person
from people import *
import people
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.render.film_transparent = True
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.36,.42,.5,1); w.node_tree.nodes['Background'].inputs[1].default_value = .28
def lamp(at, to, power, color, size):
    d = bpy.data.lights.new('l','AREA'); d.energy = power; d.color = color; d.size = size; o = bpy.data.objects.new('l',d); bpy.context.collection.objects.link(o)
    o.location = at; o.rotation_euler = (Vector(to)-Vector(at)).to_track_quat('-Z','Y').to_euler(); return o
def render(path, w, h, samples):
    s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y = w,h; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.adaptive_threshold = .02
    s.cycles.transparent_max_bounces = 24; s.cycles.max_bounces = 6; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.filepath = path
    s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('THREADS','4')); bpy.ops.render.render(write_still=True)
def worn(p, file, mat, name, fine=1, keep=None):
    meta,a = pack(file); v = fit(p,meta,a); f,u = polygons(a)
    if keep is not None:
        ok = [i for i,x in enumerate(f) if keep(v[x]).all()]; f=[f[i] for i in ok]; u=[u[i] for i in ok]
    ob = mesh(name,v,f,a['uvs'].reshape(-1,2),u,mat(meta) if callable(mat) else mat); refine(ob,fine); return ob,a.get('deleteVerts'),v
