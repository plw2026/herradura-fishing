/* Monoscopic equirectangular player: the video itself supplies every direction. */
(() => {
  'use strict';
  const PI=Math.PI, rad=PI/180;
  const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
  const clamp=x=>Math.max(-PI/2+.01,Math.min(PI/2-.01,x));
  window.KWPanorama = (canvas, video, surface, changed, failed) => {
    const gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});
    const cpu=gl?null:canvas.getContext('2d',{alpha:false});if(!gl&&!cpu)return null;
    let pr,buf,tex,vs,fs,look,aspect,stage,stageCtx,coordinates,out,oldLook='';
    if(gl){
    function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
    vs=shader(gl.VERTEX_SHADER,'attribute vec2 pos; varying vec2 point; void main(){point=pos;gl_Position=vec4(pos,0.,1.);}');
    fs=shader(gl.FRAGMENT_SHADER,`precision highp float;
      varying vec2 point; uniform sampler2D movie; uniform vec2 look; uniform float aspect;
      const float PI=3.141592653589793;
      void main(){
        float scale=min(.82,1.10/aspect);
        vec3 ray=normalize(vec3(point.x*aspect*scale,point.y*scale,1.));
        float sp=sin(look.y),cp=cos(look.y),sy=sin(look.x),cy=cos(look.x);
        ray=vec3(ray.x,cp*ray.y+sp*ray.z,-sp*ray.y+cp*ray.z);
        ray=vec3(cy*ray.x+sy*ray.z,ray.y,-sy*ray.x+cy*ray.z);
        vec2 uv=vec2(fract(.5+atan(ray.x,ray.z)/(2.*PI)),.5-asin(clamp(ray.y,-1.,1.))/PI);
        gl_FragColor=texture2D(movie,uv);
      }`);
    pr=gl.createProgram();gl.attachShader(pr,vs);gl.attachShader(pr,fs);gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const a=gl.getAttribLocation(pr,'pos');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    look=gl.getUniformLocation(pr,'look');aspect=gl.getUniformLocation(pr,'aspect');
    tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
    for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
    for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
    }else{stage=document.createElement('canvas');stage.width=768;stage.height=384;stageCtx=stage.getContext('2d',{willReadFrequently:true});}
    let yaw=0,pitch=0,offsetYaw=0,offsetPitch=0,base=null,lastSensor=null,enabled=false,motion=false,split=false,raf=0,drag=null,lastTime=-1,bad=false,disposed=false;
    function draw(){raf=0;if(!enabled||disposed)return;
      const y=wrap(yaw+offsetYaw),p=clamp(pitch+offsetPitch);
      const newFrame=video.readyState>=2&&video.videoWidth&&video.currentTime!==lastTime;
      try{
      if(gl){
        if(newFrame){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,video);lastTime=video.currentTime;}
        gl.uniform2f(look,y,p);
        const width=canvas.width/(split?2:1);gl.uniform1f(aspect,width/canvas.height);
        for(let i=0;i<(split?2:1);i++){gl.viewport(i*width,0,width,canvas.height);gl.drawArrays(gl.TRIANGLES,0,3);}
      }else if(video.readyState>=2&&video.videoWidth){
        const w=canvas.width/(split?2:1),h=canvas.height, key=[w,h,y.toFixed(3),p.toFixed(3)].join(':');
        if(newFrame||key!==oldLook){
          if(key!==oldLook){
            coordinates=new Int32Array(w*h);out=cpu.createImageData(w,h);
            const cp=Math.cos(p),sp=Math.sin(p),cy=Math.cos(y),sy=Math.sin(y),a=w/h,scale=Math.min(.82,1.10/a);
            for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
              const rx=((i+.5)/w*2-1)*a*scale,ry=(1-(j+.5)/h*2)*scale;
              const n=1/Math.hypot(rx,ry,1);const x=rx*n,yy=(cp*ry+sp)*n,z=(-sp*ry+cp)*n;
              const u=((.5+Math.atan2(cy*x+sy*z,-sy*x+cy*z)/(2*PI))%1+1)%1;
              const v=.5-Math.asin(Math.max(-1,Math.min(1,yy)))/PI;
              coordinates[k]=4*(Math.min(stage.height-1,Math.floor(v*stage.height))*stage.width+Math.min(stage.width-1,Math.floor(u*stage.width)));
            }
            oldLook=key;
          }
          stageCtx.drawImage(video,0,0,stage.width,stage.height);const data=stageCtx.getImageData(0,0,stage.width,stage.height).data;
          for(let i=0,j=0;i<coordinates.length;i++,j+=4){const k=coordinates[i];out.data[j]=data[k];out.data[j+1]=data[k+1];out.data[j+2]=data[k+2];out.data[j+3]=255;}
          cpu.putImageData(out,0,0);if(split)cpu.putImageData(out,w,0);lastTime=video.currentTime;
        }
      }
      }catch(e){if(!bad){bad=true;failed(e);}return;}
      raf=requestAnimationFrame(draw);
    }
    function stop(){enabled=false;if(raf)cancelAnimationFrame(raf);raf=0;}
    function resize(w,h,dual){split=dual;const d=gl?Math.min(devicePixelRatio||1,1.7,1800/w,1000/h):Math.min(1,760/w,480/h);oldLook='';canvas.width=Math.max(2,Math.floor(w*d/2)*2);canvas.height=Math.max(2,Math.round(h*d));}
    function orientation(e){
      if(e.alpha===null||e.beta===null||e.gamma===null)return;
      // Device rotation Z-X-Y. The screen-facing camera's forward vector is
      // rotated into the earth frame. A calibration makes the current view home.
      const a=e.alpha*rad,b=e.beta*rad,g=e.gamma*rad;
      const x=-(Math.cos(a)*Math.sin(g)+Math.sin(a)*Math.sin(b)*Math.cos(g));
      const y=-(Math.sin(a)*Math.sin(g)-Math.cos(a)*Math.sin(b)*Math.cos(g));
      const z=-Math.cos(b)*Math.cos(g);
      const current=[Math.atan2(x,y),Math.asin(Math.max(-1,Math.min(1,z)))];
      lastSensor=current;if(!base)base=current;
      yaw=wrap(current[0]-base[0]);pitch=clamp(current[1]-base[1]);
    }
    function disableMotion(){if(motion)window.removeEventListener('deviceorientation',orientation);motion=false;lastSensor=base=null;yaw=pitch=0;changed(false);}
    async function toggleMotion(){if(motion){offsetYaw=wrap(offsetYaw+yaw);offsetPitch=clamp(offsetPitch+pitch);disableMotion();return false;}
      const D=window.DeviceOrientationEvent;if(!D)return false;
      try{if(typeof D.requestPermission==='function'&&await D.requestPermission()!=='granted')return false;}catch(_){return false;}
      if(disposed||!enabled)return false;
      motion=true;base=null;window.addEventListener('deviceorientation',orientation);changed(true);return true;
    }
    function reset(){base=lastSensor;offsetYaw=offsetPitch=yaw=pitch=0;}
    function down(e){if(!enabled||e.button>0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};surface.setPointerCapture?.(e.pointerId);}
    function move(e){if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;if(Math.abs(dx)+Math.abs(dy)>1)drag.moved=true;offsetYaw=wrap(offsetYaw-dx*.007);offsetPitch=clamp(offsetPitch+dy*.007);}
    function up(e){if(drag?.id===e.pointerId){if(drag.moved){e.preventDefault();e.stopPropagation();surface.dataset.dragged='1';setTimeout(()=>delete surface.dataset.dragged,300);}drag=null;}}
    surface.addEventListener('pointerdown',down);surface.addEventListener('pointermove',move);surface.addEventListener('pointerup',up);surface.addEventListener('pointercancel',up);
    return {resize, reset, toggleMotion, begin(){bad=false;lastTime=-1;reset();}, show(){if(!enabled){enabled=true;draw();}},hide(){stop();disableMotion();}, destroy(){disposed=true;stop();disableMotion();for(const [ev,fn] of [['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up]])surface.removeEventListener(ev,fn);if(gl){gl.deleteTexture(tex);gl.deleteBuffer(buf);gl.deleteProgram(pr);gl.deleteShader(vs);gl.deleteShader(fs);}}};
  };
})();
