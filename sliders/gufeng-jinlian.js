/**
 * ============================================================================
 * 古风 · 展卷山岚 · 金莲破境 —— 四档滑杆（通用嵌入版 v7.0.0）
 * 原名：展卷山岚 · 金莲破境（Claude 原版视觉/材质/WebGL 山水/金莲爆炸特效 1:1 保留）
 * 依赖：零依赖、零框架、零 CDN。单文件即可嵌入任何网页 / H5 / Electron / WebView2 /
 *       浏览器插件 / React / Vue / 任何支持 HTML+JS 的宿主软件。
 * ----------------------------------------------------------------------------
 * 【一、最快上手（普通网页直接抄）】
 *   1. 把本文件复制到你的项目目录（例如 js/gufeng-jinlian.js）。
 *   2. 放一个容器（建议宽度 >= 280px；卡片自身 max-width:320px 自动居中）：
 *        <div id="slider-box"></div>
 *   3. 引入并挂载：
 *        <script src="./js/gufeng-jinlian.js"></script>
 *        <script>
 *          // 全局命名空间 window.FXSliders.GuFeng（同时兼容旧名 window.GuFengEffortSlider）
 *          const ctrl = window.FXSliders.GuFeng.mount({
 *            container: document.getElementById('slider-box'), // 也可直接传选择器字符串 '#slider-box'
 *            initialLevel: 0,          // 初始档位：0=关 1=低 2=中 3=高
 *            onChange: (level) => {    // 用户拖动/键盘切换档位时回调，level 为 0 / 1 / 2 / 3
 *              console.log('当前档位:', level);
 *              // 在这里把 level 映射成你自己的参数，例如 ['none','low','medium','high'][level]
 *            }
 *          });
 *          ctrl.setActive(true);  // ★关键★ 常驻在页面里请调 true 开启动画；默认挂载后是静止状态
 *        </script>
 *
 * 【二、放在弹窗 / 抽屉 / 浮层里（重要：为了省电省显卡）】
 *   - 弹窗打开并可见后：先显示弹窗 DOM，再调 ctrl.setActive(true)。
 *     （若弹窗有打开缩放动画，也可顺便立刻调 ctrl.setActive(true)，组件内部用比例定位不受缩放影响）
 *   - 弹窗关闭 / 隐藏时：调 ctrl.setActive(false)。这会彻底停掉 requestAnimationFrame 与粒子循环。
 *   - 组件彻底不用时：调 ctrl.destroy()，自动解绑事件、断开 ResizeObserver、释放 WebGL context、移除 DOM。
 *
 * 【三、挂载参数 mount(options) 完整说明】
 *   options.container   : HTMLElement 或 CSS 选择器字符串（必填，必须已存在于 DOM 中）
 *   options.initialLevel: 0|1|2|3（可选，默认 0）
 *   options.onChange    : function(level)（可选，仅在用户交互改变档位时触发；setLevel 不会触发它，避免死循环）
 *   options.title       : string（可选，左上角书法标题，默认 '神思'）
 *   options.subtitle    : string（可选，标题下小字，默认 '思考强度'）
 *   options.labels      : [string,string,string,string]（可选，底部四字档位+红印章字，默认 ['关','低','中','高']）
 *   options.poems       : [string,string,string,string]（可选，四档右侧题诗，默认 ['止水无波','微岚初起','流云出岫','气象万千']）
 *
 * 【四、返回值 ctrl 方法】
 *   ctrl.setLevel(level)  : 只改档位视觉（程序外部同步状态用），绝不触发 onChange。
 *   ctrl.getLevel()       : 返回当前档位 0..3。
 *   ctrl.setActive(bool)  : true=开启动画循环并画实时帧；false=停动画并定格当前档位静态画面。
 *   ctrl.destroy()        : 销毁实例并清理全部资源（可重复调用不报错）。
 *   ctrl.el               : 组件根 DOM 节点（方便宿主调整外层 margin 等排版）。
 *
 * 【五、React / Vue / Electron 提示】
 *   - React: 用 useRef 拿容器 div，useEffect 里 mount，返回清理函数里 ctrl.destroy()；StrictMode 双挂载安全。
 *   - 组件不会自动往 body 插任何东西，完全挂载在你指定的 container 内；样式统一注入一次 #gs-effort-style，
 *     最后一个实例 destroy 后自动移除。支持同页面同时挂多个实例。
 *   - 设备不支持 WebGL 或显卡上下文丢失时，自动退化为静态渐变条，不会白屏报错；上下文恢复后自动重建。
 * ============================================================================
 */
(function () {
  'use strict';

  var STYLE_ID = 'gs-effort-style';
  var NAMES = ['关', '低', '中', '高'];
  var POEMS = ['止水无波', '微岚初起', '流云出岫', '气象万千'];
  // 如意云纹（自绘线稿）
  var CLOUD = '<svg class="gs-cloud" viewBox="0 0 40 14" aria-hidden="true"><path d="M1 11H27C33 11 37 9 37 6C37 3 34 2 32 3C30 4 30 7 33 7M27 11C22 11 20 8 21 6C22 3 27 3 27 6C27 8 24 8 24 7M21 7C20 2 13 1 11 5C8 3 4 5 5 8C6 10 9 9 9 8"/></svg>';
  var R = 22; // 滑块中心到轨道两端的距离
  var instances = 0;

  var CSS = [
    '.gs-card{position:relative;width:100%;max-width:320px;box-sizing:border-box;margin:4px auto;padding:12px 16px 7px;',
    'border-radius:16px;background:linear-gradient(165deg,#14251f,#0a1412 70%);',
    'border:1px solid rgba(212,178,108,.42);box-shadow:0 10px 26px rgba(5,14,12,.38),inset 0 1px 0 rgba(255,238,196,.08);',
    'user-select:none;-webkit-user-select:none;-webkit-app-region:no-drag;color:#e8dcb8;',
    'font-family:"Songti SC","STSong","Source Han Serif SC","Noto Serif CJK SC","SimSun",serif;}',
    '.gs-card::after{content:"";position:absolute;inset:4px;border:1px solid rgba(212,178,108,.16);border-radius:12px;pointer-events:none;}',
    '.gs-head{display:flex;justify-content:space-between;align-items:center;padding:0 3px 11px;}',
    '.gs-brand{display:flex;flex-direction:column;align-items:flex-start;}',
    '.gs-cloud{width:34px;height:12px;fill:none;stroke:rgba(222,190,118,.7);stroke-width:1;stroke-linecap:round;}',
    '.gs-title{font-family:"STXingkai","华文行楷","STKaiti","KaiTi",serif;font-size:21px;line-height:22px;letter-spacing:3px;',
    'background:linear-gradient(165deg,#fff5d2 15%,#e6c06c 50%,#a57c34 70%,#f6dea0);-webkit-background-clip:text;background-clip:text;color:transparent;}',
    '.gs-sub{font-style:normal;font-size:9px;line-height:11px;letter-spacing:3px;color:rgba(160,202,186,.62);}',
    '.gs-crest{position:absolute;left:50%;top:8px;margin-left:-35px;width:70px;height:12px;display:flex;pointer-events:none;}',
    '.gs-crest .gs-cloud:first-child{transform:scaleX(-1);}',
    '.gs-corner{position:absolute;width:17px;height:17px;fill:none;stroke:#d9b76c;stroke-width:1.1;opacity:.85;pointer-events:none;}',
    '.gs-fx{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;border-radius:15px;}',
    '.gs-aura{position:absolute;inset:-1px;border-radius:17px;pointer-events:none;opacity:0;',
    'box-shadow:0 0 0 2px rgba(255,226,150,.9),0 0 22px 6px rgba(255,196,90,.75),0 0 48px 14px rgba(120,220,190,.35);}',
    '.gs-state{display:flex;align-items:center;gap:8px;}',
    '.gs-poem{font-family:"STKaiti","Kaiti SC","KaiTi",serif;font-size:13px;letter-spacing:3px;color:#d9d3ae;text-shadow:0 0 8px rgba(226,190,110,.35);}',
    '.gs-name{font-family:"STXingkai","华文行楷","STKaiti","KaiTi",serif;width:31px;height:31px;line-height:31px;text-align:center;font-size:21px;font-weight:700;border-radius:4px;color:#fbe9c2;'+
    'background:linear-gradient(150deg,#b24a35,#872c22);box-shadow:inset 0 0 0 1px #872c22,inset 0 0 0 2px rgba(251,226,178,.5);}',
    '.gs-zone{position:relative;height:89px;cursor:grab;touch-action:none;outline:none;}',
    '.gs-zone.gs-drag{cursor:grabbing;}',
    '.gs-track{position:absolute;left:0;right:0;top:3px;height:58px;border-radius:14px;overflow:hidden;',
    'background:#07110f;box-shadow:0 0 0 1px rgba(218,184,112,.62),0 0 0 3px rgba(5,12,10,.9),0 0 0 4px rgba(218,184,112,.2);}',
    '.gs-canvas{display:block;width:100%;height:100%;}',
    // 显卡加速不可用时的静态兜底
    '.gs-fallback{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#163f3c,#4f9f8c 60%,#caa25a);}',
    '.gs-inner{position:absolute;inset:0;border-radius:14px;pointer-events:none;',
    'box-shadow:inset 0 2px 8px rgba(0,0,0,.5),inset 0 0 0 1px rgba(255,236,190,.12);}',
    '.gs-thumb{position:absolute;left:0;top:-1px;width:22px;height:66px;pointer-events:none;will-change:transform;}',
    '.gs-thumb i{position:absolute;display:block;box-sizing:border-box;}',
    '.gs-halo{left:-15px;top:-3px;width:52px;height:72px;',
    'background:radial-gradient(closest-side,rgba(255,224,156,.62),rgba(150,220,196,.2) 55%,transparent);}',
    // 卷起的绢本：左暗右暗中间亮，做出圆柱体积
    '.gs-roll{left:3px;top:8px;width:16px;height:50px;border-radius:3px;overflow:hidden;',
    'box-shadow:-5px 0 9px rgba(0,0,0,.5),4px 0 8px rgba(0,0,0,.45);}',
    '.gs-silk{inset:0;background:repeating-linear-gradient(90deg,transparent 0 6px,rgba(120,92,44,.3) 6px 7px);}',
    '.gs-shade{inset:0;background:linear-gradient(90deg,rgba(52,38,14,.78),rgba(120,92,44,.12) 24%,',
    'rgba(255,255,244,.5) 40%,rgba(120,92,44,.08) 62%,rgba(44,32,12,.8));}',
    '.gs-roll{background:#e6d5a8;}',
    // 上下织锦边
    '.gs-brocade{left:0;width:16px;height:6px;border-top:1px solid #e9c97c;border-bottom:1px solid #e9c97c;',
    'background:linear-gradient(90deg,#0d2b38,#2b6f86 40%,#0b222c);}',
    '.gs-cord{left:0;top:23.5px;width:16px;height:3px;background:linear-gradient(90deg,#5c1c14,#d0563c 40%,#4e170f);}',
    // 金箍与玉轴头
    '.gs-collar{left:1px;width:20px;height:5px;border-radius:2px;',
    'background:linear-gradient(90deg,#6e5020,#fff0bd 36%,#c2953f 62%,#5f441a);box-shadow:0 1px 2px rgba(0,0,0,.55);}',
    '.gs-cap{left:6px;width:10px;height:6px;',
    'background:radial-gradient(circle at 36% 34%,#fbfff6,#a9d3bf 48%,#3f7d69);}',
    '.gs-zone:focus-visible .gs-collar{box-shadow:0 0 0 1.5px #9fe0cc;}',
    '.gs-label{position:absolute;bottom:2px;transform:translateX(-50%);padding-bottom:4px;font-family:"STKaiti","Kaiti SC","KaiTi",serif;font-size:14px;line-height:16px;pointer-events:none;',
    'color:rgba(178,204,192,.66);transition:color .25s;}',
    '.gs-label.gs-on{color:#ffe9b0;text-shadow:0 0 10px rgba(255,204,110,.8);}',
    '.gs-label::after{content:"";position:absolute;left:50%;bottom:0;width:0;height:1.5px;transform:translateX(-50%);',
    'background:linear-gradient(90deg,transparent,#f5d58a,transparent);transition:width .3s;}',
    '.gs-label.gs-on::after{width:28px;}'
  ].join('');

  var VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

  // 一卷会动的青绿山水：天 → 远峰 → 山岚 → 主峰(皴擦·点苔·亭) → 江水 → 扁舟 → 鹤 → 洒金
  // 未展开处只有淡墨白描；画轴走到哪，颜色与云烟就铺到哪
  var FRAG = [
    'precision highp float;',
    'uniform vec2 uRes;uniform float uDpr,uX,uT,uFlow,uE,uVel,uBurst,uBoom;',
    'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
    ' return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}',
    'float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);',
    ' for(int i=0;i<4;i++){v+=a*noise(p);p=m*p;a*=.5;}return v/.9375;}',
    // 一座奇峰：尖顶、缓坡
    'float peak(float x,float c,float w,float h){return h*exp(-pow(abs(x-c)/w,1.45)*1.9);}',
    'float rough(float x,float s){return (noise(vec2(x*9.+s,s))-.5)*.075+(noise(vec2(x*23.,s*2.))-.5)*.028;}',
    'float farH(float x){float h=max(max(peak(x,.22,.34,.52),peak(x,1.52,.40,.76)),max(peak(x,2.72,.52,.60),peak(x,3.88,.34,.80)));',
    ' h=max(h,max(peak(x,4.62,.36,.56),peak(x,2.12,.22,.50)));return .20+h*.82+rough(x,2.3);}',
    'float midH(float x){float h=max(max(peak(x,.86,.36,.62),peak(x,1.14,.20,.40)),max(peak(x,2.34,.40,.34),peak(x,3.34,.38,.56)));',
    ' h=max(h,max(peak(x,3.58,.20,.42),peak(x,4.45,.55,.34)));return .13+h*.86+rough(x,7.9);}',
    'float seg(vec2 p,vec2 a,vec2 b,float r0,float r1){vec2 pa=p-a,ba=b-a;',
    ' float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(r0,r1,h);}',
    'float fillOf(float d){return 1.-smoothstep(-.35,.45,d);}',
    'vec3 crane(vec2 d,float flap){',
    ' vec2 m=vec2(-1.8,5.*flap),t=vec2(-7.,8.5*flap+1.);',
    ' float wing=min(seg(d,vec2(.6,0.),m,2.3,1.7),seg(d,m,t,1.7,.25));',
    ' float body=seg(d,vec2(-3.5,0.),vec2(2.5,0.),.7,1.6);',
    ' float neck=min(seg(d,vec2(2.5,.2),vec2(7.8,1.7),.75,.45),length(d-vec2(8.2,1.8))-.85);',
    ' float thin=min(seg(d,vec2(8.6,1.7),vec2(11.2,1.3),.35,.15),seg(d,vec2(-3.5,-.3),vec2(-11.,-1.5),.35,.2));',
    ' float cov=fillOf(min(min(wing,body),min(neck,thin)));',
    ' float dark=max(1.-smoothstep(1.6,3.4,length(d-t)),1.-smoothstep(-.1,.4,thin));',
    ' float red=1.-smoothstep(.5,1.,length(d-vec2(8.2,2.5)));',
    ' return vec3(cov,dark,red);}',
    // 翘角小亭
    'float pavilion(vec2 d){',
    ' float roof=min(seg(d,vec2(0.,8.2),vec2(-5.,5.4),.9,.55),seg(d,vec2(0.,8.2),vec2(5.,5.4),.9,.55));',
    ' roof=min(roof,min(seg(d,vec2(-5.,5.4),vec2(-6.4,6.6),.5,.2),seg(d,vec2(5.,5.4),vec2(6.4,6.6),.5,.2)));',
    ' float eave=seg(d,vec2(-4.2,5.2),vec2(4.2,5.2),.55,.55);',
    ' float post=min(seg(d,vec2(-2.8,5.),vec2(-2.8,0.),.45,.45),seg(d,vec2(2.8,5.),vec2(2.8,0.),.45,.45));',
    ' float base=seg(d,vec2(-4.,.2),vec2(4.,.2),.55,.55);',
    ' float tip=seg(d,vec2(0.,8.4),vec2(0.,11.),.55,.2);',
    ' return fillOf(min(min(roof,eave),min(min(post,base),tip)));}',
    'void main(){',
    ' vec2 css=gl_FragCoord.xy/uDpr;float H=uRes.y/uDpr;float W=uRes.x/uDpr;vec2 p=css/H;float aa=1./(H*uDpr);',
    ' float e=uE;float warm=smoothstep(.45,1.,e);float px=1./H;',
    ' float wob=(fbm(vec2(p.y*3.,uT*.35))-.5)*22.;',
    ' float open=1.-smoothstep(-1.,7.,css.x-uX+wob*.16);',
    ' vec2 c=vec2(uX/H,.5),d=p-c;float ang=uVel*exp(-dot(d,d)*1.1)*2.8*sign(d.y+.001);',
    ' vec2 sp=c+mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*d;',
    ' vec2 s=vec2(sp.x*.55-uFlow*.6,sp.y*2.0);',
    ' vec2 q=vec2(fbm(s+vec2(0.,uT*.13)),fbm(s+vec2(5.2,1.3)-uT*.11));',
    ' vec2 r=vec2(fbm(s+1.5*q+vec2(1.7,9.2)+uT*.12),fbm(s+1.5*q+vec2(8.3,2.8)-uT*.10));',
    ' float f=fbm(s+1.7*r);',
    ' vec3 gold=vec3(.98,.78,.38),pale=vec3(1.,.96,.84),celadon=vec3(.60,.88,.78);',
    // 天
    ' vec3 col=mix(vec3(.13,.31,.32),vec3(.022,.066,.11),smoothstep(.2,1.,p.y));',
    ' col+=gold*warm*.38*exp(-pow((p.y-.58-.12*(r.x-.5))*3.2,2.));',
    ' vec2 mp=css-vec2(W*.66,H*(.56+.24*e));float md=length(mp);',
    ' col+=vec3(1.,.87,.57)*((1.-smoothstep(4.6,6.0,md))*.72+exp(-md*.10)*.28+(1.-smoothstep(0.,1.2,abs(md-10.5-1.5*sin(uT*1.3))))*.18)*smoothstep(.2,.8,e);',
    // 远峰：石青
    ' float h1=farH(p.x);float m1=1.-smoothstep(h1-aa,h1+aa,p.y);',
    ' float cun1=noise(vec2((p.x+p.y*.28)*46.,p.y*7.));',
    ' vec3 far=mix(vec3(.08,.23,.31),vec3(.14,.47,.68),smoothstep(h1-.40,h1-.02,p.y));',
    ' far*=.84+.32*cun1;',
    ' col=mix(col,far,m1*.94);',
    ' col=mix(col,gold,(1.-smoothstep(0.,1.3*px,abs(p.y-h1)))*(.30+.38*e));',
    // 山岚
    ' float band=exp(-pow((p.y-.38-.28*(q.y-.5))*3.4,2.));',
    ' float cloud=smoothstep(.34,.74,f)*(.12+.88*band);',
    ' float silk=pow(1.-abs(sin((f+r.x*.6-q.y*.3)*6.)),10.)*smoothstep(.40,.70,q.x);',
    ' vec3 mist=mix(celadon,pale,smoothstep(.45,.75,r.y));',
    ' mist=mix(mist,gold*1.08,smoothstep(.40,.68,q.x*.4+r.x*.6)*warm);',
    ' col=mix(col,mist,clamp(cloud*(.62+.34*e),0.,1.));',
    // 主峰：赭石脚、石绿腰、石青顶，披麻皴与点苔
    ' float h2=midH(p.x);float m2=1.-smoothstep(h2-aa,h2+aa,p.y);',
    ' float t=clamp((p.y-.10)/max(h2-.10,.05),0.,1.);',
    ' vec3 midc=mix(vec3(.38,.27,.12),vec3(.05,.29,.23),smoothstep(.02,.34,t));',
    ' midc=mix(midc,vec3(.17,.66,.47),smoothstep(.38,.74,t));',
    ' midc=mix(midc,vec3(.13,.50,.70),smoothstep(.74,.98,t)*smoothstep(.40,.60,h2));',
    ' float cun=noise(vec2((p.x*(1.)+(p.y-h2)*sin(p.x*7.)*.5)*58.,p.y*9.));',
    ' midc*=.76+.48*cun;',
    ' col=mix(col,midc,m2*(.98-.26*cloud*(1.-t)));',
    ' float shimmer=pow(.5+.5*sin(css.x*.045-uT*1.7),6.);',
    ' col=mix(col,mix(gold,pale,shimmer),(1.-smoothstep(0.,1.5*px,abs(p.y-h2)))*(.44+.30*e+.26*shimmer*e));',
    ' vec2 mc=vec2(css.x/4.2,(p.y-h2)*H/3.4);vec2 mi=floor(mc);',
    ' float moss=step(.62,hash(mi))*(1.-smoothstep(.16,.36,length(fract(mc)-.5)))*step(-1.,mi.y)*step(mi.y,0.)*step(.34,h2);',
    ' col=mix(col,vec3(.015,.10,.085),moss*.8);',
    // 亭
    ' float pv=pavilion(css-vec2(.86*H,midH(.86)*H-2.));',
    ' col=mix(col,mix(vec3(.93,.72,.36),pale,shimmer*.6),pv);',
    // 江水：倒影与粼粼金线
    ' float wl=.17+.018*sin(p.x*3.1)+(noise(vec2(p.x*5.,3.))-.5)*.03;',
    ' float water=1.-smoothstep(wl-aa,wl+aa,p.y);',
    ' vec3 wc=mix(vec3(.02,.09,.11),vec3(.09,.33,.38),smoothstep(0.,wl,p.y));',
    ' wc+=vec3(.10,.36,.28)*(1.-smoothstep(h2-.3,h2,wl*2.2-p.y))*(noise(vec2(p.x*14.,p.y*60.-uT))*.5);',
    ' float rip=pow(.5+.5*sin(css.y*2.1+sin(css.x*.11+uT*1.4)*1.3),8.)*smoothstep(.48,.72,noise(vec2(css.x*.085-uT*.7,css.y*.55)));',
    ' wc+=mix(celadon,gold,warm)*rip*(.34+.4*e);',
    ' col=mix(col,wc,water);',
    // 近岸坡石
    ' float h3=max(peak(p.x,.05,.55,.34),max(peak(p.x,2.55,.30,.17),peak(p.x,4.95,.55,.30)))+rough(p.x,13.1)*.6-.012;',
    ' col=mix(col,vec3(.016,.075,.068),(1.-smoothstep(h3-aa,h3+aa,p.y))*.96);',
    ' col=mix(col,gold,(1.-smoothstep(0.,1.2*px,abs(p.y-h3)))*.44*step(.03,h3));',
    // 扁舟一叶
    ' vec2 bd=css-vec2(mod(uT*3.2+W*.30,W+40.)-20.,H*.085+sin(uT*1.6)*.5);',
    ' float hull=min(seg(bd,vec2(-6.,1.),vec2(-2.,-.8),.35,1.3),seg(bd,vec2(-2.,-.8),vec2(3.,-.8),1.3,1.3));',
    ' hull=min(hull,seg(bd,vec2(3.,-.8),vec2(7.,1.4),1.3,.3));',
    ' float man=min(seg(bd,vec2(1.,0.),vec2(1.,3.4),1.2,.7),seg(bd,vec2(-1.2,4.),vec2(3.2,4.),.6,.6));',
    ' float pole=seg(bd,vec2(2.,3.),vec2(8.5,-2.),.25,.25);',
    ' col=mix(col,vec3(.93,.78,.48),fillOf(min(min(hull,man),pole))*smoothstep(.1,.4,e));',
    // 脚下薄雾与游丝
    ' float low=smoothstep(.36,.80,fbm(vec2(sp.x*1.7-uFlow*1.6,sp.y*3.+uT*.1)+q));',
    ' col=mix(col,mist,low*exp(-pow((p.y-.20)*7.,2.))*.42);',
    ' col+=mix(celadon,gold,warm)*silk*(.07+.20*e);',
    // 仙鹤
    ' for(int i=0;i<3;i++){float k=float(i);float show=smoothstep(.55+k*.17,.68+k*.17,e);',
    '  float span=W+50.;float lift=uBoom>=0.?exp(-uBoom*1.6)*(1.-exp(-uBoom*9.))*(5.+k*3.):0.;',
    '  vec2 cp=vec2(mod(uT*(13.+k*2.5)+120.-k*37.,span)-25.,H*(.80-.085*k+.04*sin(uT*.9+k*2.))+lift);',
    '  vec3 cr=crane((css-cp)/(1.08-k*.15),sin(uT*(4.5+k*.6)+k*2.1+(uBoom>=0.?uBoom*8.:0.)));',
    '  vec3 feather=mix(mix(vec3(1.,.97,.89),vec3(.05,.08,.09),cr.y),vec3(.85,.2,.14),cr.z);',
    '  col=mix(col,feather,cr.x*show*open);}',
    ' col=mix(vec3(dot(col,vec3(.3,.55,.15))),col,.28+.72*clamp(e*2.2,0.,1.));',
    // 未展开：淡墨白描
    ' float line=(1.-smoothstep(0.,1.3*px,abs(p.y-h1)))*.55+(1.-smoothstep(0.,1.3*px,abs(p.y-h2)))*.85;',
    ' line+=pavilion(css-vec2(.86*H,midH(.86)*H-2.))*.7+rip*water*.25;',
    ' vec3 ink=vec3(.022,.062,.056)+vec3(.42,.52,.46)*line*.42+vec3(.3,.45,.4)*cloud*.10;',
    ' col=mix(ink,col,open);',
    ' float front=exp(-abs(css.x-uX+wob*.2)/13.);col+=mix(celadon,gold,warm)*front*(.10+.30*e)*(.4+f);',
    // 洒金流萤
    ' for(int i=0;i<2;i++){float k=float(i);float cell=10.+k*7.;',
    '  vec2 g=vec2(css.x-uFlow*H*(.55+k*.45),css.y-uT*(2.+k*2.)+sin(css.x*.04+uT+k*2.)*3.)/cell;',
    '  vec2 id=floor(g);float h=hash(id+k*17.);',
    '  if(h>.95-.22*e){vec2 o=.2+.6*vec2(hash(id+3.1),hash(id+7.7));vec2 v=(fract(g)-o)*cell;float dd=length(v);',
    '   float tw=pow(.5+.5*sin(uT*(1.6+3.*h)+h*40.),4.);',
    '   float spk=exp(-dd*dd*1.4)+.22*exp(-dd*.8)+step(.985,h)*exp(-abs(v.x*v.y)*2.5-dd*.55);',
    '   col+=mix(pale,gold,hash(id+11.))*spk*tw*(open*.9+.08)*(.35+.65*e);}}',
    ' if(uBurst<1.){float rad=length(vec2(css.x-uX,(css.y-H*.5)*1.6));float z=(rad-uBurst*180.)/10.;',
    '  col+=pale*exp(-z*z)*(1.-uBurst)*(.25+.6*f);}',
    // 破境：金光自画轴处横扫全卷
    ' if(uBoom>=0.){float dist=abs(css.x-uX);float z=(dist-uBoom*430.)/22.;',
    '  col+=vec3(1.,.82,.45)*(exp(-z*z)*exp(-uBoom*1.7)*.55+exp(-uBoom*5.)*.22+exp(-uBoom*1.8)*.09*(.4+f));}',
    ' gl_FragColor=vec4(min(col,vec3(1.)),1.);',
    '}'
  ].join('\n');

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function toLevel(v) { v = Math.round(Number(v)); return isFinite(v) ? clamp(v, 0, 3) : 0; }
  function at(i) { return 'calc(' + R + 'px + (100% - ' + R * 2 + 'px) * ' + i / 3 + ')'; }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function validArr4(v) {
    return Object.prototype.toString.call(v) === '[object Array]' && v.length === 4;
  }

  function mount(opts) {
    opts = opts || {};
    var container = typeof opts.container === 'string' ? document.querySelector(opts.container) : opts.container;
    if (!container || !container.appendChild) throw new Error('FXSliders.GuFeng.mount: 缺少有效的 opts.container（元素或选择器）');
    var onChange = typeof opts.onChange === 'function' ? opts.onChange : function () {};
    var optNames = validArr4(opts.labels) ? opts.labels : NAMES;
    var optPoems = validArr4(opts.poems) ? opts.poems : POEMS;
    var optTitle = opts.title != null ? String(opts.title) : '神思';
    var optSubtitle = opts.subtitle != null ? String(opts.subtitle) : '思考强度';
    var ariaLabel = optSubtitle || '滑杆档位';

    if (!document.getElementById(STYLE_ID)) {
      var style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = CSS;
      document.head.appendChild(style);
    }
    instances++;

    var root = document.createElement('div');
    root.className = 'gs-card';
    var corners = ['left:6px;top:6px', 'right:6px;top:6px;transform:scaleX(-1)',
      'left:6px;bottom:6px;transform:scaleY(-1)', 'right:6px;bottom:6px;transform:scale(-1)'].map(function (pos) {
      return '<svg class="gs-corner" style="' + pos + '" viewBox="0 0 17 17" aria-hidden="true">' +
        '<path d="M1 16V5Q1 1 5 1H16M4 12V4H12V8H8"/></svg>';
    }).join('');
    root.innerHTML = corners + '<div class="gs-crest">' + CLOUD + CLOUD + '</div>' +
      '<div class="gs-head"><span class="gs-brand"><span class="gs-title">' + esc(optTitle) + '</span><em class="gs-sub">' + esc(optSubtitle) + '</em></span>' +
      '<span class="gs-state"><span class="gs-poem"></span><span class="gs-name"></span></span></div>' +
      '<div class="gs-zone" role="slider" tabindex="0" aria-label="' + esc(ariaLabel) + '" aria-valuemin="0" aria-valuemax="3">' +
      '<div class="gs-track"><canvas class="gs-canvas"></canvas><div class="gs-inner"></div></div>' +
      '<div class="gs-thumb"><i class="gs-halo"></i>' +
      '<i class="gs-roll"><i class="gs-silk"></i><i class="gs-brocade" style="top:3px"></i><i class="gs-cord"></i>' +
      '<i class="gs-brocade" style="bottom:3px"></i><i class="gs-shade"></i></i>' +
      '<i class="gs-cap" style="top:0;border-radius:5px 5px 1px 1px"></i><i class="gs-collar" style="top:4px"></i>' +
      '<i class="gs-collar" style="top:57px"></i><i class="gs-cap" style="top:60px;border-radius:1px 1px 5px 5px"></i></div>' +
      optNames.map(function (n, i) { return '<span class="gs-label" style="left:' + at(i) + '">' + esc(n) + '</span>'; }).join('') +
      '</div><canvas class="gs-fx"></canvas><div class="gs-aura"></div>';
    container.appendChild(root);

    function $(s) { return root.querySelector(s); }
    var zone = $('.gs-zone'), track = $('.gs-track'), canvas = $('.gs-canvas');
    var thumb = $('.gs-thumb'), halo = $('.gs-halo'), silk = $('.gs-silk');
    var nameEl = $('.gs-name'), poemEl = $('.gs-poem');
    var labels = root.querySelectorAll('.gs-label');

    var gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    var program = null, buffer = null, uni = {}, fallback = null;

    var level = toLevel(opts.initialLevel);
    var pos = level, vel = 0, target = level;
    var dragging = false, pointerId = null;
    var active = false, destroyed = false, raf = 0, last = 0;
    var time = 7, flow = 3, drift = 0, swirl = 0, burst = 1, lastX = null;
    var W = 286, H = 58, dpr = 1;

    var fx = $('.gs-fx'), g = fx.getContext('2d');
    var motes = [], moteAcc = 0, ox = 16, oy = 68, fxW = 320, fxH = 140, shown = level;

    function makeGlow(rgb) {
      var c = document.createElement('canvas');
      c.width = c.height = 32;
      var k = c.getContext('2d'), gr = k.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(255,252,236,1)');
      gr.addColorStop(0.22, 'rgba(' + rgb + ',.8)');
      gr.addColorStop(1, 'rgba(' + rgb + ',0)');
      k.fillStyle = gr;
      k.fillRect(0, 0, 32, 32);
      return c;
    }
    var glowGold = makeGlow('255,204,108'), glowJade = makeGlow('140,226,204');

    function emit(x, y, vx, vy, life, size, leaf) {
      if (motes.length > (boom >= 0 ? 460 : 150)) return;
      motes.push({ x: x, y: y, vx: vx, vy: vy, age: 0, life: life, size: size, leaf: leaf,
        rot: Math.random() * 6.28, spin: (Math.random() - 0.5) * 11, jade: Math.random() < 0.3 });
    }

    var aura = $('.gs-aura'), boom = -1, boomX = 0, boomY = 0, running = [];
    var puffGold = makePuff('255,205,112'), puffJade = makePuff('132,222,196');

    function makePuff(rgb) { // 不规则烟团贴图
      var c = document.createElement('canvas');
      c.width = c.height = 96;
      var k = c.getContext('2d');
      for (var i = 0; i < 18; i++) {
        var a = Math.random() * 6.28, d = Math.random() * 22, rr = 12 + Math.random() * 14;
        var x = 48 + Math.cos(a) * d, y = 48 + Math.sin(a) * d;
        var gr = k.createRadialGradient(x, y, 0, x, y, rr);
        gr.addColorStop(0, 'rgba(' + rgb + ',.16)');
        gr.addColorStop(1, 'rgba(' + rgb + ',0)');
        k.fillStyle = gr;
        k.fillRect(0, 0, 96, 96);
      }
      return c;
    }

    function play(el, frames, timing) {
      if (!el.animate) return;
      running.push(el.animate(frames, timing));
      if (running.length > 8) running.shift();
    }

    function explode() { // 拉满：一下炸开
      boom = 0;
      boomX = ox + thumbX(3);
      boomY = oy + H / 2;
      for (var i = 0; i < 96; i++) { // 流星金芒
        var a = Math.random() * 6.283, v = 90 + Math.random() * 330;
        motes.push({ x: boomX, y: boomY, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.62, age: 0,
          life: 0.45 + Math.random() * 0.85, size: 0.7 + Math.random() * 1.3, spark: true, jade: Math.random() < 0.28,
          leaf: false, rot: 0, spin: 0 });
      }
      for (var j = 0; j < 70; j++) { // 金箔
        var b = Math.random() * 6.283, u = 50 + Math.random() * 200;
        emit(boomX, boomY, Math.cos(b) * u, Math.sin(b) * u * 0.7 - 55, 0.9 + Math.random() * 1.1, 2.5 + Math.random() * 4, true);
      }
      play(root, [{ transform: 'scale(1)' }, { transform: 'scale(.975)', offset: 0.12 }, { transform: 'scale(1.035)', offset: 0.34 },
        { transform: 'scale(.995)', offset: 0.62 }, { transform: 'scale(1)' }], { duration: 520, easing: 'ease-out' });
      play(aura, [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 0 }], { duration: 1100, easing: 'ease-out' });
    }

    function drawBoomBack() { // 光芒、水墨金环、烟浪
      var t = boom, k = Math.min(1, t / 1.6), out = 1 - Math.pow(1 - k, 3);
      var fade = Math.max(0, 1 - t / 1.25);
      g.save();
      g.translate(boomX, boomY);
      for (var i = 0; i < 18; i++) {
        var a = i * 0.349 + t * 0.35, len = 70 + out * 260 * (0.55 + (i * 7 % 5) / 10), half = 0.022 + (i % 3) * 0.018;
        var gr = g.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
        gr.addColorStop(0, 'rgba(255,238,184,' + (0.55 * fade * fade) + ')');
        gr.addColorStop(1, 'rgba(255,200,100,0)');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(Math.cos(a - half) * len, Math.sin(a - half) * len);
        g.lineTo(Math.cos(a + half) * len, Math.sin(a + half) * len);
        g.fill();
      }
      for (var n = 0; n < 3; n++) {
        var q = clamp((t - n * 0.11) / 0.85, 0, 1);
        if (q <= 0 || q >= 1) continue;
        var rad = 8 + (1 - Math.pow(1 - q, 3)) * (330 - n * 50);
        g.strokeStyle = (n === 1 ? 'rgba(150,232,206,' : 'rgba(255,224,150,') + (1 - q) * 0.85 + ')';
        g.lineWidth = (1 - q) * (7 - n * 2) + 0.6;
        g.beginPath();
        g.ellipse(0, 0, rad, rad * 0.55, 0, 0, Math.PI * 2);
        g.stroke();
      }
      for (var m = 0; m < 16; m++) {
        var b = m * 0.393 + (m % 2) * 0.2, dist = out * (60 + (m * 37 % 110));
        var size = 26 + out * (54 + m % 4 * 14);
        g.globalAlpha = Math.max(0, 1 - t / 1.5) * 0.85;
        g.drawImage(m % 3 ? puffGold : puffJade, Math.cos(b) * dist * 1.6 - size / 2, Math.sin(b) * dist * 0.6 - size / 2, size, size);
      }
      g.globalAlpha = Math.max(0, 1 - t / 0.3) * 0.5;
      var flash = 80 + t * 420;
      g.drawImage(glowGold, -flash / 2, -flash / 2, flash, flash);
      g.restore();
      g.globalAlpha = 1;
    }

    // 流光绫：沿样条盘旋一周的金青飘带，宽窄起伏像绸缎在翻面
    function ribbonPoint(u, lane) {
      var w = fxW, h = fxH, o = lane * 9;
      var P = [[boomX, boomY], [w * 0.84, 26 + o], [w * 0.55, 34 - o], [w * 0.24, 22 + o], [w * 0.07, h * 0.48],
        [w * 0.24, h - 22 - o], [w * 0.55, h - 36 + o], [w * 0.84, h - 20 - o], [w + 24, h * 0.42 + o], [w * 0.8, -30], [w * 0.6, -60]];
      var n = P.length - 1, i = clamp(Math.floor(u), 0, n - 1), f = clamp(u - i, 0, 1);
      var a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)];
      return [0, 1].map(function (k) {
        return 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f);
      });
    }

    function drawRibbons() {
      var tints = ['255,206,104', '132,230,204', '255,240,200'];
      for (var lane = -1; lane <= 1; lane++) {
        var head = (boom - 0.1 - (lane + 1) * 0.09) * 6.4;
        if (head <= 0 || head > 14) continue;
        var rgb = tints[lane + 1], left = [], right = [], mid = [];
        for (var i = 0; i <= 60; i++) {
          var u = head - i * 0.055;
          if (u < 0) break;
          var p = ribbonPoint(u, lane), q = ribbonPoint(u + 0.04, lane);
          var a = Math.atan2(q[1] - p[1], q[0] - p[0]), nx = -Math.sin(a), ny = Math.cos(a);
          var wave = Math.sin(i * 0.2 - boom * 9 + lane * 2) * 4 * Math.min(1, i / 12);
          var wd = (0.6 + 5.2 * Math.abs(Math.sin(i * 0.11 - boom * 5 + lane))) * (1 - i / 62) * Math.min(1, 0.2 + i / 8);
          var cx = p[0] + nx * wave, cy = p[1] + ny * wave;
          mid.push([cx, cy]);
          left.push([cx + nx * wd, cy + ny * wd]);
          right.push([cx - nx * wd, cy - ny * wd]);
        }
        if (mid.length < 3) continue;
        var tail = mid[mid.length - 1], front = mid[0];
        var gr = g.createLinearGradient(front[0], front[1], tail[0] + 0.1, tail[1] + 0.1);
        gr.addColorStop(0, 'rgba(' + rgb + ',.85)');
        gr.addColorStop(0.55, 'rgba(' + rgb + ',.42)');
        gr.addColorStop(1, 'rgba(' + rgb + ',0)');
        g.fillStyle = gr;
        g.beginPath();
        left.concat(right.reverse()).forEach(function (pt, k) { g[k ? 'lineTo' : 'moveTo'](pt[0], pt[1]); });
        g.closePath();
        g.fill();
        g.strokeStyle = gr;
        g.lineWidth = 0.7;
        [left, mid].forEach(function (line) {
          g.beginPath();
          line.forEach(function (pt, k) { g[k ? 'lineTo' : 'moveTo'](pt[0], pt[1]); });
          g.stroke();
        });
        g.drawImage(glowGold, front[0] - 8, front[1] - 8, 16, 16);
      }
    }

    // 金莲：画卷中央层层绽开，再化作光散去
    function drawLotus() {
      var t = boom - 0.1;
      if (t <= 0 || t > 1.7) return;
      var fade = Math.min(1, t * 6) * clamp((1.7 - t) / 0.9, 0, 1);
      g.save();
      g.translate(ox + W * 0.48, oy + H * 0.56);
      g.scale(1, 0.78);
      [[14, 70, 0, 0], [10, 50, 0.08, 1], [8, 31, 0.16, 0]].forEach(function (layer, n) {
        var k = clamp((t - layer[2]) / 0.55, 0, 1);
        if (!k) return;
        var open = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); // 略微过冲的绽放
        var len = layer[1] * open, wid = len * 0.2;
        var rgb = layer[3] ? '140,232,208' : '255,208,112';
        var gr = g.createRadialGradient(0, 0, len * 0.15, 0, 0, Math.max(1, len));
        gr.addColorStop(0, 'rgba(' + rgb + ',0)');
        gr.addColorStop(1, 'rgba(' + rgb + ',' + 0.42 * fade + ')');
        g.fillStyle = gr;
        g.strokeStyle = 'rgba(255,238,190,' + 0.75 * fade + ')';
        g.lineWidth = 0.8;
        for (var i = 0; i < layer[0]; i++) {
          g.save();
          g.rotate(i * Math.PI * 2 / layer[0] + n * 0.22 + t * (n % 2 ? -0.25 : 0.25));
          g.beginPath();
          g.moveTo(0, 0);
          g.bezierCurveTo(len * 0.3, -wid * 1.5, len * 0.75, -wid, len, 0);
          g.bezierCurveTo(len * 0.75, wid, len * 0.3, wid * 1.5, 0, 0);
          g.fill();
          g.stroke();
          g.restore();
        }
      });
      g.restore();
    }

    function stepFx(dt, x, speed, e) {
      var cx = ox + x, fast = Math.abs(speed);
      if (boom >= 0) { boom += dt; if (boom > 2.6) boom = -1; }
      if (dragging && pos > 2.3) { // 蓄势：四周金气向画轴汇聚
        for (var c = 0; c < 3; c++) {
          if (Math.random() > (pos - 2.3) * 1.3) continue;
          var an = Math.random() * 6.283, rr = 26 + Math.random() * 40;
          emit(cx + Math.cos(an) * rr, oy + H / 2 + Math.sin(an) * rr * 0.7,
            -Math.cos(an) * rr * 2.6, -Math.sin(an) * rr * 1.8, 0.36, 3 + Math.random() * 4, false);
        }
      }
      moteAcc += dt * (0.6 + e * e * 13);
      while (moteAcc >= 1) { // 自画卷上方升起的流萤
        moteAcc -= 1;
        emit(ox + Math.random() * Math.max(20, x), oy + 2 + Math.random() * 8,
          (Math.random() - 0.5) * 8, -7 - Math.random() * 16, 1.1 + Math.random() * 1.3, 3 + Math.random() * 4, false);
      }
      if (fast > 25) { // 拖动时画轴两端甩出流光
        for (var i = 0; i < Math.min(4, Math.ceil(fast / 130)); i++) {
          emit(cx - Math.random() * speed * dt, oy + (Math.random() < 0.5 ? -1 : H + 1) + (Math.random() - 0.5) * 6,
            -speed * 0.12 + (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 22, 0.35 + Math.random() * 0.45, 4 + Math.random() * 5, false);
        }
      }
      for (var n = motes.length - 1; n >= 0; n--) {
        var m = motes[n];
        m.age += dt;
        if (m.age >= m.life) { motes.splice(n, 1); continue; }
        if (m.spark) { var drag = Math.pow(0.08, dt); m.vx *= drag; m.vy = m.vy * drag + 40 * dt; }
        else if (m.leaf) { m.vy += 85 * dt; m.vx *= Math.pow(0.25, dt); m.rot += m.spin * dt; }
        else m.vx += Math.sin(time * 2.2 + m.rot) * 14 * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
      }
    }

    function celebrate() { // 落档：金箔纷飞
      var cx = ox + thumbX(level);
      for (var i = 0; i < level * 13 + 6; i++) {
        var a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 85;
        emit(cx, oy + H / 2, Math.cos(a) * v, Math.sin(a) * v * 0.75 - 38, 0.7 + Math.random() * 0.7,
          2 + Math.random() * 3.2, i % 3 !== 0);
      }
    }

    function drawFx(e) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, fxW, fxH);
      g.globalCompositeOperation = 'lighter';

      var power = clamp((e - 0.4) / 0.6, 0, 1); // 鎏金沿轨道边走动
      if (power > 0) {
        var w = W + 2, h = H + 2, r = 15, sw = w - r * 2, sh = h - r * 2, arc = Math.PI * r / 2;
        var total = 2 * (sw + sh) + 4 * arc;
        var segs = [sw, arc, sh, arc, sw, arc, sh, arc];
        var point = function (d) {
          d = ((d % total) + total) % total;
          var i = 0;
          while (d > segs[i]) { d -= segs[i]; i++; }
          var x0 = ox - 1, y0 = oy - 1, t = d / r;
          if (i === 0) return [x0 + r + d, y0];
          if (i === 1) return [x0 + w - r + Math.sin(t) * r, y0 + r - Math.cos(t) * r];
          if (i === 2) return [x0 + w, y0 + r + d];
          if (i === 3) return [x0 + w - r + Math.cos(t) * r, y0 + h - r + Math.sin(t) * r];
          if (i === 4) return [x0 + w - r - d, y0 + h];
          if (i === 5) return [x0 + r - Math.sin(t) * r, y0 + h - r + Math.cos(t) * r];
          if (i === 6) return [x0, y0 + h - r - d];
          return [x0 + r - Math.cos(t) * r, y0 + r - Math.sin(t) * r];
        };
        for (var c = 0; c < 2; c++) {
          var head = time * 62 + c * total / 2;
          for (var j = 0; j < 40; j++) {
            var p = point(head - j * 2.2), size = 11 * (1 - j / 46);
            g.globalAlpha = power * Math.pow(1 - j / 40, 1.6) * 0.55;
            g.drawImage(c ? glowJade : glowGold, p[0] - size / 2, p[1] - size / 2, size, size);
          }
        }
      }

      if (boom >= 0) { drawBoomBack(); drawLotus(); }

      motes.forEach(function (m) {
        var k = m.age / m.life;
        if (m.spark) {
          g.globalAlpha = 1 - k;
          g.strokeStyle = m.jade ? '#a6f0d8' : '#ffdf96';
          g.lineWidth = m.size;
          g.beginPath();
          g.moveTo(m.x, m.y);
          g.lineTo(m.x - m.vx * 0.06, m.y - m.vy * 0.06);
          g.stroke();
          g.fillStyle = '#fffbe8';
          g.fillRect(m.x - m.size / 2, m.y - m.size / 2, m.size, m.size);
        } else if (m.leaf) {
          var flip = Math.abs(Math.cos(m.rot * 1.7)); // 金箔翻面时明暗闪动
          g.save();
          g.translate(m.x, m.y);
          g.rotate(m.rot);
          g.globalAlpha = 1 - k * k;
          g.fillStyle = flip > 0.75 ? '#fff3c4' : '#d9a947';
          g.fillRect(-m.size / 2, -m.size * flip / 2, m.size, Math.max(0.6, m.size * flip));
          g.restore();
        } else {
          g.globalAlpha = Math.sin(Math.PI * k) * 0.9;
          g.drawImage(m.jade ? glowJade : glowGold, m.x - m.size / 2, m.y - m.size / 2, m.size, m.size);
        }
      });
      g.globalAlpha = 1;
      if (boom >= 0) drawRibbons();
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }

    function initGL() {
      if (!gl || gl.isContextLost()) return false;
      function shader(type, src) {
        var sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.warn('[gs] shader:', gl.getShaderInfoLog(sh));
        return sh;
      }
      var vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
      program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { program = null; return false; }
      gl.useProgram(program);
      buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(program, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      ['uRes', 'uDpr', 'uX', 'uT', 'uFlow', 'uE', 'uVel', 'uBurst', 'uBoom'].forEach(function (n) {
        uni[n] = gl.getUniformLocation(program, n);
      });
      return true;
    }

    function useFallback() {
      if (fallback) return;
      fallback = document.createElement('div');
      fallback.className = 'gs-fallback';
      track.insertBefore(fallback, canvas.nextSibling);
    }

    function thumbX(v) { return R + (W - R * 2) * v / 3; }

    function resize() {
      if (destroyed) return;
      W = track.clientWidth || W;
      H = track.clientHeight || H;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      var cw = Math.round(W * dpr), ch = Math.round(H * dpr);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      fxW = root.clientWidth || fxW;
      fxH = root.clientHeight || fxH;
      ox = zone.offsetLeft + track.offsetLeft || ox;
      oy = zone.offsetTop + track.offsetTop || oy;
      var fw = Math.round(fxW * dpr), fh = Math.round(fxH * dpr);
      if (fx.width !== fw || fx.height !== fh) { fx.width = fw; fx.height = fh; }
    }

    function draw() {
      if (destroyed) return;
      var x = thumbX(pos), e = clamp(pos / 3, 0, 1);
      var breath = 0.5 + 0.5 * Math.sin(time * (1.4 + e * 1.4));

      var shake = dragging && pos > 2.3 ? (Math.random() - 0.5) * (pos - 2.3) * 2.2 : 0; // 蓄力微颤
      thumb.style.transform = 'translate3d(' + (x - 11 + shake) + 'px,0,0) scale(' + (dragging ? 1.06 : 1) + ')';
      silk.style.backgroundPosition = ((x * 0.9) % 112).toFixed(2) + 'px 0'; // 移动时轴面纹路跟着转
      halo.style.opacity = (0.12 + e * 0.55 + breath * (0.08 + e * 0.25)).toFixed(3);
      halo.style.transform = 'scale(' + (0.86 + e * 0.14 + breath * e * 0.12).toFixed(3) + ')';
      drawFx(e);
      if (fallback) fallback.style.width = x + 'px';

      if (!program || gl.isContextLost()) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uni.uRes, canvas.width, canvas.height);
      gl.uniform1f(uni.uDpr, canvas.width / W);
      gl.uniform1f(uni.uX, x);
      gl.uniform1f(uni.uT, time);
      gl.uniform1f(uni.uFlow, flow);
      gl.uniform1f(uni.uE, e);
      gl.uniform1f(uni.uVel, swirl);
      gl.uniform1f(uni.uBurst, burst);
      gl.uniform1f(uni.uBoom, boom);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function step(dt) {
      if (dragging) {
        pos += (target - pos) * (1 - Math.exp(-dt * 26));
        vel = 0;
      } else {
        vel += ((level - pos) * 210 - vel * 23) * dt;
        pos = clamp(pos + vel * dt, -0.04, 3.04);
        if (Math.abs(level - pos) < 0.001 && Math.abs(vel) < 0.01) { pos = level; vel = 0; }
      }
      var x = thumbX(pos), speed = lastX === null ? 0 : (x - lastX) / dt;
      lastX = x;
      // 手速带动烟：drift 让整股烟被拖着走，swirl 让滑块处打旋，松手后慢慢回稳
      drift += (clamp(speed / 260, -2.2, 2.2) - drift) * Math.min(1, dt * 5);
      swirl += (clamp(speed / 420, -1.1, 1.1) - swirl) * Math.min(1, dt * 4);
      var e = clamp(pos / 3, 0, 1);
      time += dt * (0.45 + e * 0.95);
      flow += dt * (0.07 + e * 0.42 + drift);
      if (burst < 1) burst = Math.min(1, burst + dt / 0.75);
      stepFx(dt, x, speed, e);
    }

    function frame(now) {
      raf = 0;
      if (!active || destroyed) return;
      if (!root.isConnected) { active = false; return; }
      raf = requestAnimationFrame(frame);
      var busy = dragging || pos !== level || burst < 1 || boom >= 0 || Math.abs(drift) > 0.05 || (motes.length > 0 && motes[motes.length - 1].leaf);
      if (!busy && now - last < 31) return; // 静置约 30fps，给本地模型留显卡
      var dt = clamp((now - last) / 1000, 0.001, 0.05);
      last = now;
      step(dt);
      draw();
    }

    function stopLoop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    function syncText() {
      var prev = shown;
      shown = dragging ? toLevel(target) : level;
      if (shown !== prev && active && nameEl.animate) { // 换档时盖一下印、题跋浮现（一次性动画）
        nameEl.animate([{ transform: 'scale(1.55) rotate(-9deg)', opacity: 0 }, { transform: 'none', opacity: 1 }],
          { duration: 300, easing: 'cubic-bezier(.2,1.5,.4,1)' });
        poemEl.animate([{ transform: 'translateY(6px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
          { duration: 420, easing: 'ease-out' });
      }
      nameEl.textContent = optNames[shown];
      poemEl.textContent = optPoems[shown];
      for (var i = 0; i < labels.length; i++) labels[i].classList.toggle('gs-on', i === shown);
      zone.setAttribute('aria-valuenow', shown);
      zone.setAttribute('aria-valuetext', optNames[shown]);
    }

    function still() { // 静止落位，画一帧
      pos = level; vel = 0; drift = 0; swirl = 0; burst = 1; lastX = null; motes.length = 0; boom = -1;
      running.forEach(function (a) { a.cancel(); }); running.length = 0;
      draw();
    }

    function commit(next) {
      level = next;
      syncText();
      if (active) { burst = 0; if (level === 3) explode(); else { boom = -1; celebrate(); } } else still();
      onChange(level);
    }

    function pointerValue(ev) {
      var rect = track.getBoundingClientRect();
      var frac = rect.width ? (ev.clientX - rect.left) / rect.width : 0; // 不受弹窗缩放动画影响
      return clamp((frac * W - R) / (W - R * 2) * 3, 0, 3);
    }

    function endDrag() {
      var id = pointerId;
      dragging = false;
      pointerId = null;
      zone.classList.remove('gs-drag');
      if (id !== null && zone.hasPointerCapture(id)) zone.releasePointerCapture(id);
    }

    function follow(ev) {
      target = pointerValue(ev);
      syncText();
      if (!active) { pos = target; draw(); }
    }

    function onDown(ev) {
      if (ev.button !== 0 || dragging) return;
      ev.preventDefault();
      resize();
      dragging = true;
      pointerId = ev.pointerId;
      zone.setPointerCapture(pointerId);
      zone.classList.add('gs-drag');
      follow(ev);
    }

    function onMove(ev) {
      if (dragging && ev.pointerId === pointerId) follow(ev);
    }

    function onUp(ev) {
      if (!dragging || ev.pointerId !== pointerId) return;
      var next = toLevel(pointerValue(ev));
      endDrag();
      commit(next);
    }

    function onCancel(ev) { // 被打断：回到原档，不触发 onChange
      if (!dragging || ev.pointerId !== pointerId) return;
      endDrag();
      syncText();
      if (!active) still();
    }

    function onKey(ev) {
      var next = null;
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowUp') next = level + 1;
      else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowDown') next = level - 1;
      else if (ev.key === 'Home') next = 0;
      else if (ev.key === 'End') next = 3;
      if (next === null) return;
      ev.preventDefault();
      next = clamp(next, 0, 3);
      if (next !== level && !dragging) commit(next);
    }

    var listeners = [
      [zone, 'pointerdown', onDown], [zone, 'pointermove', onMove], [zone, 'pointerup', onUp],
      [zone, 'pointercancel', onCancel], [zone, 'lostpointercapture', onCancel], [zone, 'keydown', onKey],
      // 本地模型把显存挤爆时上下文可能丢失，恢复后自动重建
      [canvas, 'webglcontextlost', function (ev) { ev.preventDefault(); program = null; }],
      [canvas, 'webglcontextrestored', function () { if (initGL()) draw(); }]
    ];
    listeners.forEach(function (l) { l[0].addEventListener(l[1], l[2]); });

    var observer = new ResizeObserver(function () {
      if (!track.clientWidth) return;
      resize();
      draw();
    });
    observer.observe(track);

    if (!initGL()) useFallback();
    syncText();
    resize();
    draw();

    return {
      el: root,
      getLevel: function () { return level; },
      setLevel: function (v) {
        if (destroyed) return;
        level = toLevel(v);
        syncText();
        if (!active) still();
      },
      setActive: function (on) {
        if (destroyed || !!on === active) return;
        active = !!on;
        if (active) {
          resize();
          still();
          last = performance.now();
          raf = requestAnimationFrame(frame);
        } else {
          stopLoop();
          if (dragging) { endDrag(); syncText(); }
          still();
        }
      },
      destroy: function () {
        if (destroyed) return;
        destroyed = true;
        active = false;
        stopLoop();
        if (dragging) endDrag();
        observer.disconnect();
        listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2]); });
        if (gl) {
          if (program) gl.deleteProgram(program);
          if (buffer) gl.deleteBuffer(buffer);
          var lose = gl.getExtension('WEBGL_lose_context');
          if (lose) lose.loseContext();
        }
        root.remove();
        if (--instances === 0) {
          var st = document.getElementById(STYLE_ID);
          if (st) st.remove();
        }
      }
    };
  }

  var api = { mount: mount };
  if (typeof window !== 'undefined') {
    window.FXSliders = window.FXSliders || {};
    window.FXSliders.GuFeng = api;
    // 兼容旧版直接引用 window.GuFengEffortSlider 的代码（不会覆盖已存在的其他组件）
    if (!window.GuFengEffortSlider) window.GuFengEffortSlider = api;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
