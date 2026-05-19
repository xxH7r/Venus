// Running in global scope using local scripts

// ==========================================================================
// 1. 全局状态与配置
// ==========================================================================
let scene, camera, renderer, controls;
let statueWrapper;
let loadedModel = null;
let shadowFloor;

let matrixMaterial; 

const autoRotate = true;

// ==========================================================================
// 2. 核心初始化
// ==========================================================================
function init() {
    const container = document.getElementById('canvas-container');

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.FogExp2(0x000000, 0.05);

    camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 3, 10);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = false; 
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.5;
    container.appendChild(renderer.domElement);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.04;
    controls.minDistance = 3.0;
    controls.maxDistance = 12.0;
    controls.maxPolarAngle = Math.PI / 2 + 0.02;
    controls.target.set(0, 0.1, 0);

    statueWrapper = new THREE.Group();
    scene.add(statueWrapper);

    // ==========================================================================
    // 🌟 稳定版：柔和点阵呼吸雕塑 (Preferred Version)
    // ==========================================================================
    matrixMaterial = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0.0 },
            uColorBase: { value: new THREE.Color(0x333538) },
            uColorHighlight: { value: new THREE.Color(0xffffff) }
        },
        vertexShader: `
            uniform float uTime;
            attribute vec3 aNormal;
            attribute vec3 aRandom;
            
            varying float vBreath;
            
            void main() {
                vec3 pos = position;
                vec4 worldPosPre = modelMatrix * vec4(pos, 1.0);
                
                float individualPhase = uTime * 0.5 + worldPosPre.y * 0.8;
                float breath = pow((sin(individualPhase) + 1.0) * 0.5, 3.0); 
                vBreath = breath;
                
                vec3 breathOffset = aNormal * (breath * 0.06);
                pos += breathOffset;
                
                gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
                gl_PointSize = 2.0 * (1.0 + breath * 0.5); 
                gl_PointSize *= (10.0 / - (modelViewMatrix * vec4(pos, 1.0)).z);
            }
        `,
        fragmentShader: `
            uniform vec3 uColorBase;
            uniform vec3 uColorHighlight;
            varying float vBreath;
            
            void main() {
                vec2 circCoord = 2.0 * gl_PointCoord - 1.0;
                float dist = length(circCoord);
                if (dist > 1.0) discard;
                
                // 使用极其柔和的衰减作为 Alpha
                float alpha = pow(1.0 - dist, 2.0) * 0.4;
                
                vec3 color = mix(uColorBase, uColorHighlight, vBreath * 0.5 + 0.5);
                gl_FragColor = vec4(color, alpha);
            }
        `,
        transparent: true,
        blending: THREE.NormalBlending,
        depthWrite: false,
    });

    loadHighPolyModel();
    window.addEventListener('resize', onWindowResize);
    animate();
}

function loadHighPolyModel() {
    const loader = new THREE.STLLoader();
    loader.load('venus.stl', (geometry) => {
        geometry.rotateX(-Math.PI / 2);
        
        const posAttr = geometry.getAttribute('position');
        const normAttr = geometry.getAttribute('normal'); 
        
        const newPositions = [];
        const newNormals = [];
        const randoms = [];
        
        for (let i = 0; i < posAttr.count; i += 5) {
            newPositions.push(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
            newNormals.push(normAttr.getX(i), normAttr.getY(i), normAttr.getZ(i));
            randoms.push(Math.random(), Math.random(), Math.random());
        }
        
        const sampledGeometry = new THREE.BufferGeometry();
        sampledGeometry.setAttribute('position', new THREE.Float32BufferAttribute(newPositions, 3));
        sampledGeometry.setAttribute('aNormal', new THREE.Float32BufferAttribute(newNormals, 3));
        sampledGeometry.setAttribute('aRandom', new THREE.Float32BufferAttribute(randoms, 3));
        
        loadedModel = new THREE.Points(sampledGeometry, matrixMaterial);
        
        const box = new THREE.Box3().setFromObject(loadedModel);
        const size = box.getSize(new THREE.Vector3());
        const scaleFactor = 4.15 / size.y;
        
        statueWrapper.scale.set(scaleFactor, scaleFactor, scaleFactor);
        statueWrapper.add(loadedModel);
        
        document.getElementById('loader-overlay').classList.add('loader-hidden');
    });
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    requestAnimationFrame(animate);
    if (autoRotate && statueWrapper) statueWrapper.rotation.y += 0.0012; 
    if (matrixMaterial) matrixMaterial.uniforms.uTime.value = performance.now() * 0.001;
    controls.update();
    renderer.render(scene, camera);
}

window.onload = init;
