"""Export the preview actor and two loopable animation clips, then load them back."""
import base64
import os
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
three = root.parents[1] / 'node_modules/three'
def serve(route):
    url = route.request.url
    if url == 'http://localhost/':
        return route.fulfill(path=root / 'Luma.html',content_type='text/html')
    allowed = ['exporters/GLTFExporter.js','loaders/GLTFLoader.js',
               'utils/TextureUtils.js','utils/BufferGeometryUtils.js']
    if url == 'http://localhost/three.module.js':
        return route.fulfill(path=three / 'build/three.module.js', content_type='text/javascript')
    for src in allowed:
        if url == 'http://localhost/'+src:
            return route.fulfill(path=three/'examples/jsm'/src, content_type='text/javascript')
    route.abort()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),
                               args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':760,'height':520})
    page.set_default_timeout(90000)
    page.on('pageerror',lambda ex:print(str(ex)))
    page.route('**/*',serve)
    page.add_init_script("window.requestAnimationFrame=()=>0;Date.now=()=>1700000000000")
    page.goto('http://localhost/')
    page.wait_for_function('!!materials.grass.map && !!faceArt.image && !!horizon.image',polling=100)
    data=page.evaluate("""async()=>{
        const map=document.createElement('script')
        map.type='importmap'
        map.textContent=JSON.stringify({imports:{three:'/three.module.js'}})
        document.head.appendChild(map)
        const {GLTFExporter}=await import('/exporters/GLTFExporter.js')
        const {GLTFLoader}=await import('/loaders/GLTFLoader.js')
        const a=resident,root=a.g
        root.name='Outfit_A'
        root.children.filter(m=>m.material?.map===shade).forEach(m=>root.remove(m))
        a.bag.name='Satchel'
        a.tails.forEach((m,i)=>m.name='Sash_'+i)
        const nodes=[...a.rig.bones,a.bag,...a.tails]
        const clips=[false,true].map(walking=>{
            const frames=walking?36:120,times=[],record=nodes.map(()=>({quaternion:[],position:[]}))
            for(let i=0;i<=frames;i++){
                const phase=i/frames*TAU, t=walking? .61+.059*sin(phase):1.48*(1-cos(phase))
                times.push(i/30)
                a.step=phase
                a.pace=walking?1:0
                move(a,V(.1,0,3.5),t,0)
                a.head.rotation.x=.027
                nodes.forEach((o,j)=>{
                    record[j].position.push(...o.position.toArray())
                    record[j].quaternion.push(...o.quaternion.toArray())
                })
            }
            const tracks=[]
            nodes.forEach((o,i)=>{
                tracks.push(new T.QuaternionKeyframeTrack(o.name+'.quaternion',times,record[i].quaternion))
                if(i<2) tracks.push(new T.VectorKeyframeTrack(o.name+'.position',times,record[i].position))
            })
            return new T.AnimationClip(walking?'Walk':'Idle',-1,tracks)
        })
        a.step=0;a.pace=0
        move(a,V(.1,0,3.5),0,0)
        root.position.set(0,0,0)
        root.rotation.set(0,0,0)
        root.traverse(o=>{
            if(!o.isMesh)return
            const c=o.geometry.attributes.color
            if(c)for(let i=0;i<c.array.length;i++)c.array[i]=Math.min(1,Math.max(0,c.array[i]))
        })
        root.updateMatrixWorld(true)
        const file=await new GLTFExporter().parseAsync(root,{binary:true,animations:clips,trs:true})
        const {scene:model,animations}=await new GLTFLoader().parseAsync(file,'')
        let skinned=0,bones=0
        model.traverse(o=>{if(o.isSkinnedMesh)skinned++;if(o.isBone)bones++})
        if(skinned!==7||bones!==15||animations.length!==2)throw Error([skinned,bones,animations])
        const mixer=new T.AnimationMixer(model)
        for(const clip of animations){
            mixer.stopAllAction()
            mixer.clipAction(clip).play()
            mixer.setTime(.25)
            model.updateMatrixWorld(true)
            const bounds=new T.Box3().setFromObject(model,true)
            if(!(bounds.max.y>1.78 && bounds.max.y<2.1 && bounds.min.y>-.13 && bounds.min.y<.16))throw Error('Invalid animation bounds '+JSON.stringify(bounds))
        }
        root.visible=false
        scene.add(model)
        viewStudy('figure')
        frame(prev)
        root.visible=false
        model.position.copy(root.position)
        model.rotation.y=-.15
        renderer.render(scene,cam)
        return new Promise(resolve=>{
            const r=new FileReader()
            r.onloadend=()=>resolve(r.result.split(',')[1])
            r.readAsDataURL(new Blob([file]))
        })
    }""")
    page.screenshot(path=root/'GLB-check.png')
    (root/'Outfit-A.glb').write_bytes(base64.b64decode(data))
    print('PASS GLB round trip, 7 skinned meshes, 15 bones, Idle and Walk')
    browser.close()
