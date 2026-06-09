/**
 * WARZONE: The Final Clash - Hybrid WebGL Rendering Engine & Shaders
 * Author: Antigravity Agent
 * 
 * Implements a dual-visual dichotomy:
 * 1. Left Side: 3D Photorealistic Molten-Rock Demon (procedural geometry + GLSL volcanic normal/emissive shader).
 * 2. Right Side: 2D Stylized Anime Ninja (procedural canvas texture + GLSL cel-shading and outline shader).
 * 3. Ground: Split Battle Grid (magma cracks on left, neon digital grid on right).
 */

// Global reference for animations
let battleScene;

class WarzoneBattleScene {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) return;

        this.width = this.container.clientWidth;
        this.height = this.container.clientHeight;

        this.clock = new THREE.Clock();
        this.uniforms = {
            u_time: { value: 0.0 },
            u_resolution: { value: new THREE.Vector2(this.width, this.height) }
        };

        this.initThree();
        this.createProceduralTextures();
        this.createSplitGrid();
        this.createDemon3D();
        this.createNinja2D();
        this.animate();

        window.addEventListener('resize', () => this.onWindowResize());
    }

    initThree() {
        // Scene & Renderer
        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.FogExp2(0x0a0412, 0.04);

        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(this.width, this.height);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.container.appendChild(this.renderer.domElement);

        // Camera
        this.camera = new THREE.PerspectiveCamera(45, this.width / this.height, 0.1, 100);
        this.camera.position.set(0, 5, 12);
        this.camera.lookAt(0, 1.2, 0);

        // Lighting
        const ambientLight = new THREE.AmbientLight(0x201530, 0.8);
        this.scene.add(ambientLight);

        // Demon volcanic glow (red light)
        this.demonLight = new THREE.PointLight(0xff3300, 3, 10);
        this.demonLight.position.set(-3, 2, 1);
        this.scene.add(this.demonLight);

        // Ninja energy glow (cyan light)
        this.ninjaLight = new THREE.PointLight(0x00f0ff, 2, 8);
        this.ninjaLight.position.set(3, 1.5, 1);
        this.scene.add(this.ninjaLight);
    }

    createProceduralTextures() {
        // Procedurally generate a 2D anime-style Ninja sprite on a temporary canvas
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');

        // Draw Stylized Ninja (crisp outline and dynamic blue slash lines)
        ctx.clearRect(0, 0, 512, 512);
        
        // Dynamic jumping pose outline
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 14;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        // Helper path for drawing ninja
        ctx.beginPath();
        // Head / Mask
        ctx.arc(256, 120, 35, 0, Math.PI * 2);
        // Scarf trailing
        ctx.moveTo(230, 125);
        ctx.quadraticCurveTo(170, 100, 140, 130);
        ctx.quadraticCurveTo(180, 135, 230, 130);
        // Torso / Gi
        ctx.moveTo(256, 155);
        ctx.lineTo(220, 260);
        ctx.lineTo(290, 260);
        ctx.closePath();
        // Arms & Swords (Dual cyan blades)
        ctx.moveTo(220, 170);
        ctx.lineTo(150, 190); // Left arm
        ctx.moveTo(290, 170);
        ctx.lineTo(370, 180); // Right arm
        // Legs (Leaping pose)
        ctx.moveTo(225, 260);
        ctx.lineTo(190, 340);
        ctx.lineTo(150, 350); // Left leg
        ctx.moveTo(280, 260);
        ctx.lineTo(310, 340);
        ctx.lineTo(350, 380); // Right leg
        ctx.stroke();

        // Fill Gi (Dark Grey)
        ctx.fillStyle = '#2b2d35';
        ctx.beginPath();
        ctx.arc(256, 120, 31, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(256, 155);
        ctx.lineTo(224, 256);
        ctx.lineTo(288, 256);
        ctx.closePath();
        ctx.fill();

        // Fill Scarf (Beige/Grey)
        ctx.fillStyle = '#a69fa9';
        ctx.beginPath();
        ctx.moveTo(230, 125);
        ctx.quadraticCurveTo(170, 100, 140, 130);
        ctx.quadraticCurveTo(180, 135, 230, 130);
        ctx.fill();

        // Draw Mask Eye Slot (Glowing Cyan eyes)
        ctx.fillStyle = '#1c1c1f';
        ctx.beginPath();
        ctx.ellipse(256, 115, 22, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#00f0ff';
        ctx.beginPath();
        ctx.arc(248, 115, 3, 0, Math.PI * 2);
        ctx.arc(264, 115, 3, 0, Math.PI * 2);
        ctx.fill();

        // Draw Glowing Cyan Swords
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 15;
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 10;
        ctx.beginPath();
        // Left Katana slash arc
        ctx.moveTo(150, 190);
        ctx.quadraticCurveTo(100, 120, 80, 240);
        // Right Katana slash arc
        ctx.moveTo(370, 180);
        ctx.quadraticCurveTo(440, 190, 480, 100);
        ctx.stroke();

        this.ninjaTexture = new THREE.CanvasTexture(canvas);
    }

    createSplitGrid() {
        // Vertex Shader for the Grid
        const gridVS = `
            varying vec2 vUv;
            varying vec3 vWorldPosition;
            void main() {
                vUv = uv;
                vec4 worldPos = modelMatrix * vec4(position, 1.0);
                vWorldPosition = worldPos.xyz;
                gl_Position = projectionMatrix * viewMatrix * worldPos;
            }
        `;

        // GLSL Shader 3: Split Ground Grid (Volcanic Magma vs Cyber Neon)
        const gridFS = `
            uniform float u_time;
            varying vec2 vUv;
            varying vec3 vWorldPosition;

            // Simplex Noise 2D
            vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }
            float snoise(vec2 v){
                const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                        -0.577350269189626, 0.024390243902439);
                vec2 i  = floor(v + dot(v, C.yy) );
                vec2 x0 = v -   i + dot(i, C.xx) ;
                vec2 i1;
                i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
                vec4 x12 = x0.xyxy + C.xxzz;
                x12.xy -= i1;
                i = mod(i, 289.0);
                vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
                + i.x + vec3(0.0, i1.x, 1.0 ));
                vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy),
                    dot(x12.zw,vWorldPosition.xy)), 0.0);
                m = m*m ;
                m = m*m ;
                vec3 x = 2.0 * fract(p * C.www) - 1.0 ;
                vec3 h = abs(x) - 0.5 ;
                vec3 a0 = x - floor(x + 0.5);
                vec3 m1 = 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
                vec3 g;
                g.x  = a0.x  * x0.x  + h.x  * x0.y;
                g.yz = a0.yz * x12.xz + h.yz * x12.yw;
                return 130.0 * dot(m, g);
            }

            void main() {
                float splitLine = vWorldPosition.x;
                vec4 finalColor = vec4(0.0);

                if (splitLine < -0.1) {
                    // LEFT: Demonic Magma Grid
                    float noiseVal = snoise(vUv * 15.0 + vec2(u_time * 0.1, 0.0));
                    
                    // Base Volcanic Rock color
                    vec3 rockColor = vec3(0.08, 0.05, 0.05);
                    
                    // Lava vein cracks
                    float lavaVein = smoothstep(0.4, 0.7, noiseVal);
                    vec3 lavaColor = vec3(1.0, 0.2 + 0.3 * sin(u_time * 2.0), 0.0) * (1.2 + 0.4 * noiseVal);
                    
                    // Mix rock and lava
                    vec3 sideColor = mix(rockColor, lavaColor, lavaVein);
                    
                    // Add subtle glow lines
                    float gridLine = step(0.97, fract(vUv.x * 20.0)) + step(0.97, fract(vUv.y * 20.0));
                    sideColor += vec3(0.3, 0.05, 0.0) * gridLine;
                    
                    finalColor = vec4(sideColor, 1.0);
                } 
                else if (splitLine > 0.1) {
                    // RIGHT: Earth Digital Cyber Grid
                    vec2 gridUv = vUv * 20.0;
                    vec2 grid = abs(fract(gridUv - 0.5) - 0.5) / fwidth(gridUv);
                    float line = min(grid.x, grid.y);
                    float lineIntensity = 1.0 - min(line, 1.0);
                    
                    // Digital grid background (dark tech-purple)
                    vec3 bgColor = vec3(0.03, 0.02, 0.08);
                    
                    // Cyber cyan grid lines
                    vec3 gridColor = vec3(0.0, 0.9, 1.0) * lineIntensity;
                    
                    // Dynamic horizontal neon scan line
                    float scanline = smoothstep(0.98, 1.0, sin(vUv.y * 50.0 - u_time * 3.0));
                    gridColor += vec3(0.0, 0.6, 1.0) * scanline * 0.5;

                    finalColor = vec4(mix(bgColor, gridColor, lineIntensity + scanline * 0.3), 1.0);
                } 
                else {
                    // CENTER: Chaotic Magma/Energy Boundary Clash
                    float factor = (splitLine + 0.1) / 0.2; // Blend range [0, 1]
                    vec3 clashColor = mix(vec3(1.0, 0.1, 0.0), vec3(0.0, 0.8, 1.0), factor);
                    
                    // Plasma lightning flicker
                    float flicker = sin(u_time * 25.0) * 0.25 + 0.75;
                    clashColor *= flicker * 2.0;

                    finalColor = vec4(clashColor, 1.0);
                }

                // Fade grid into background in distance
                float depthFade = smoothstep(20.0, 5.0, length(vWorldPosition.yz));
                gl_FragColor = finalColor * depthFade;
            }
        `;

        const gridMat = new THREE.ShaderMaterial({
            vertexShader: gridVS,
            fragmentShader: gridFS,
            uniforms: this.uniforms,
            transparent: true
        });

        const gridGeo = new THREE.PlaneGeometry(30, 30, 20, 20);
        this.gridMesh = new THREE.Mesh(gridGeo, gridMat);
        this.gridMesh.rotation.x = -Math.PI / 2;
        this.gridMesh.position.y = 0;
        this.scene.add(this.gridMesh);
    }

    createDemon3D() {
        // Master GLSL Shader 1: Photorealistic 3D Molten Volcanic Demon (Phong Lighting + Emissive Lava + Normals)
        const demonVS = `
            uniform float u_time;
            varying vec2 vUv;
            varying vec3 vNormal;
            varying vec3 vViewPosition;
            varying vec3 vWorldPosition;

            void main() {
                vUv = uv;
                
                // Normal vectors in camera space
                vNormal = normalize(normalMatrix * normal);
                
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                vViewPosition = -mvPosition.xyz;
                
                vec4 worldPos = modelMatrix * vec4(position, 1.0);
                vWorldPosition = worldPos.xyz;
                
                gl_Position = projectionMatrix * mvPosition;
            }
        `;

        const demonFS = `
            uniform float u_time;
            varying vec2 vUv;
            varying vec3 vNormal;
            varying vec3 vViewPosition;
            varying vec3 vWorldPosition;

            // 3D Noise for surface bump maps
            float hash(vec3 p) {
                p = fract(p * vec3(443.8975, 397.2973, 491.1871));
                p += dot(p.xyz, p.yzx + 19.19);
                return fract(p.x * p.y * p.z);
            }
            float noise3D(vec3 p) {
                vec3 i = floor(p);
                vec3 f = fract(p);
                f = f*f*(3.0-2.0*f);
                return mix(mix(mix(hash(i+vec3(0,0,0)), hash(i+vec3(1,0,0)), f.x),
                               mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
                           mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x),
                               mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z);
            }

            void main() {
                // Procedural bump normal map
                float n = noise3D(vWorldPosition * 4.0);
                vec3 bumpedNormal = normalize(vNormal + vec3(n * 0.15 - 0.075));

                // 3D Lighting Setup (Direct light source)
                vec3 lightDir = normalize(vec3(-2.0, 3.0, 4.0));
                vec3 viewDir = normalize(vViewPosition);
                vec3 halfDir = normalize(lightDir + viewDir);

                // Diffuse Lighting (PBR-esque rough volcanic stone)
                float diff = max(dot(bumpedNormal, lightDir), 0.0);
                vec3 diffColor = vec3(0.12, 0.1, 0.1) * diff; // Charcoal volcanic rock

                // Specular Highlights
                float spec = pow(max(dot(bumpedNormal, halfDir), 0.0), 32.0);
                vec3 specColor = vec3(0.3, 0.25, 0.25) * spec;

                // Emissive molten lava veins (animated)
                float lavaNoise = noise3D(vWorldPosition * 2.0 + vec3(0.0, u_time * 0.2, 0.0));
                float lavaVein = smoothstep(0.45, 0.65, lavaNoise);
                
                // Pulsating orange color of magma
                float lavaPulse = sin(u_time * 2.5) * 0.15 + 0.85;
                vec3 lavaColor = vec3(1.0, 0.25, 0.0) * lavaVein * lavaPulse * 2.2;

                // Final color composition
                vec3 finalColor = diffColor + specColor + lavaColor;
                gl_FragColor = vec4(finalColor, 1.0);
            }
        `;

        this.demonMaterial = new THREE.ShaderMaterial({
            vertexShader: demonVS,
            fragmentShader: demonFS,
            uniforms: this.uniforms
        });

        // Procedurally craft a fierce, spikey Demonic Behemoth silhouette
        this.demonGroup = new THREE.Group();

        // 1. Torso (Cracked Obsidian Sphere)
        const torsoGeo = new THREE.SphereGeometry(1.6, 32, 32);
        const torso = new THREE.Mesh(torsoGeo, this.demonMaterial);
        this.demonGroup.add(torso);

        // 2. Head
        const headGeo = new THREE.SphereGeometry(0.8, 16, 16);
        const head = new THREE.Mesh(headGeo, this.demonMaterial);
        head.position.set(0, 1.8, 0);
        this.demonGroup.add(head);

        // 3. Giant Spiked Horns
        const hornGeo = new THREE.ConeGeometry(0.25, 1.8, 16);
        
        const leftHorn = new THREE.Mesh(hornGeo, this.demonMaterial);
        leftHorn.position.set(-0.6, 2.6, 0.3);
        leftHorn.rotation.set(0.4, 0, -0.6);
        this.demonGroup.add(leftHorn);

        const rightHorn = new THREE.Mesh(hornGeo, this.demonMaterial);
        rightHorn.position.set(0.6, 2.6, 0.3);
        rightHorn.rotation.set(0.4, 0, 0.6);
        this.demonGroup.add(rightHorn);

        // 4. Large volcanic spikes on shoulders/back
        for (let i = 0; i < 6; i++) {
            const spike = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.0, 8), this.demonMaterial);
            const angle = (i / 5) * Math.PI - Math.PI/2;
            spike.position.set(Math.sin(angle) * 1.5, 1.0 + Math.cos(angle) * 0.8, -0.6);
            spike.rotation.set(-0.8, 0, angle);
            this.demonGroup.add(spike);
        }

        this.demonGroup.position.set(-3.2, 1.5, 0);
        this.scene.add(this.demonGroup);
    }

    createNinja2D() {
        // Master GLSL Shader 2: Stylized 2D Anime Sprite (Billboard alignment + Cel Shading + Edge Outline + Trails)
        const ninjaVS = `
            uniform float u_time;
            varying vec2 vUv;
            varying vec3 vViewPosition;

            void main() {
                vUv = uv;
                
                // BILLBOARD LOGIC: Cancel camera rotation so the 2D sprite plane always faces camera
                vec3 cameraRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
                vec3 cameraUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
                
                vec3 billboardPos = position.x * cameraRight * 2.5 + position.y * cameraUp * 2.5;
                vec4 mvPosition = modelViewMatrix * vec4(billboardPos, 1.0);
                
                gl_Position = projectionMatrix * mvPosition;
            }
        `;

        const ninjaFS = `
            uniform sampler2D u_ninjaTexture;
            uniform float u_time;
            varying vec2 vUv;

            void main() {
                vec4 texColor = texture2D(u_ninjaTexture, vUv);

                // Discard fully transparent pixels
                if (texColor.a < 0.05) {
                    discard;
                }

                // STYLIZED CEL SHADING: Quantize visual brightness
                float brightness = (texColor.r + texColor.g + texColor.b) / 3.0;
                float celValue = 1.0;
                if (brightness < 0.3) celValue = 0.25;
                else if (brightness < 0.6) celValue = 0.65;
                else celValue = 1.0;

                // Colorize the ninja
                vec3 baseColor = texColor.rgb * celValue;

                // EDGE OUTLINE DETECTION: Sample opacity around the edges
                float outlineThickness = 0.008;
                float aLeft   = texture2D(u_ninjaTexture, vUv + vec2(-outlineThickness, 0.0)).a;
                float aRight  = texture2D(u_ninjaTexture, vUv + vec2(outlineThickness, 0.0)).a;
                float aUp     = texture2D(u_ninjaTexture, vUv + vec2(0.0, outlineThickness)).a;
                float aDown   = texture2D(u_ninjaTexture, vUv + vec2(0.0, -outlineThickness)).a;

                // Draw thick black anime lines
                if (aLeft < 0.1 || aRight < 0.1 || aUp < 0.1 || aDown < 0.1) {
                    baseColor = vec3(0.0); // Pitch black outline
                }

                // NEON ENERGY GLOW (Pulsating cyan blade light bleed)
                float pulse = sin(u_time * 8.0) * 0.15 + 0.85;
                vec3 energyGlow = vec3(0.0, 0.94, 1.0) * (1.0 - celValue) * 0.4 * pulse;

                gl_FragColor = vec4(baseColor + energyGlow, texColor.a);
            }
        `;

        this.ninjaUniforms = {
            u_time: this.uniforms.u_time,
            u_ninjaTexture: { value: this.ninjaTexture }
        };

        this.ninjaMaterial = new THREE.ShaderMaterial({
            vertexShader: ninjaVS,
            fragmentShader: ninjaFS,
            uniforms: this.ninjaUniforms,
            transparent: true,
            side: THREE.DoubleSide
        });

        // 2D Plane geometry representing billboard sprite
        const spriteGeo = new THREE.PlaneGeometry(1, 1);
        this.ninjaMesh = new THREE.Mesh(spriteGeo, this.ninjaMaterial);
        
        // Match battlefield placement
        this.ninjaMesh.position.set(3.0, 1.4, 0);
        this.scene.add(this.ninjaMesh);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const elapsed = this.clock.getElapsedTime();
        this.uniforms.u_time.value = elapsed;

        // Subtle idle breathing animations
        if (this.demonGroup) {
            this.demonGroup.position.y = 1.5 + Math.sin(elapsed * 1.5) * 0.08;
            this.demonGroup.rotation.y = elapsed * 0.1;
        }

        if (this.ninjaMesh) {
            this.ninjaMesh.position.y = 1.4 + Math.cos(elapsed * 2.2) * 0.05;
        }

        // Camera sway
        this.camera.position.x = Math.sin(elapsed * 0.4) * 0.5;

        this.renderer.render(this.scene, this.camera);
    }

    onWindowResize() {
        this.width = this.container.clientWidth;
        this.height = this.container.clientHeight;

        this.camera.aspect = this.width / this.height;
        this.camera.updateProjectionMatrix();

        this.renderer.setSize(this.width, this.height);
        this.uniforms.u_resolution.value.set(this.width, this.height);
    }

    // Hybrid Animation Actions
    triggerAttack(faction) {
        if (faction === 'EARTH_COALITION') {
            this.ninjaStrikeAnimation();
        } else {
            this.demonStompAnimation();
        }
    }

    ninjaStrikeAnimation() {
        if (!this.ninjaMesh) return;
        const mesh = this.ninjaMesh;
        const startX = 3.0;
        
        // Fast anime dash timeline
        // 1. Dash to target
        new TWEEN.Tween(mesh.position)
            .to({ x: -1.0, y: 1.8, z: 0.5 }, 200)
            .easing(TWEEN.Easing.Quadratic.Out)
            .onComplete(() => {
                // 2. Dash back
                new TWEEN.Tween(mesh.position)
                    .to({ x: startX, y: 1.4, z: 0 }, 400)
                    .easing(TWEEN.Easing.Exponential.Out)
                    .start();
            })
            .start();

        // Flash Light
        this.ninjaLight.intensity = 8.0;
        new TWEEN.Tween(this.ninjaLight)
            .to({ intensity: 2.0 }, 600)
            .start();
    }

    demonStompAnimation() {
        if (!this.demonGroup) return;
        const group = this.demonGroup;
        const startY = group.position.y;

        // Volcanic Smash timeline
        // 1. Jump up
        new TWEEN.Tween(group.position)
            .to({ y: startY + 1.2 }, 300)
            .easing(TWEEN.Easing.Quadratic.Out)
            .onComplete(() => {
                // 2. Stomp down
                new TWEEN.Tween(group.position)
                    .to({ y: startY - 0.4 }, 100)
                    .easing(TWEEN.Easing.Bounce.Out)
                    .onComplete(() => {
                        // Return to idle
                        new TWEEN.Tween(group.position)
                            .to({ y: startY }, 200)
                            .start();
                        // Trigger Camera Shake
                        this.cameraShake();
                    })
                    .start();
            })
            .start();

        // Volcanic Flare Light
        this.demonLight.intensity = 12.0;
        new TWEEN.Tween(this.demonLight)
            .to({ intensity: 3.0 }, 700)
            .start();
    }

    cameraShake() {
        const cam = this.camera;
        const startX = cam.position.x;
        const startY = cam.position.y;
        
        new TWEEN.Tween(cam.position)
            .to({ x: startX + 0.4, y: startY + 0.3 }, 50)
            .yoyo(true)
            .repeat(4)
            .onComplete(() => {
                cam.position.set(startX, startY, 12);
            })
            .start();
    }
}

// Global script tween loop
function animateTweens() {
    requestAnimationFrame(animateTweens);
    TWEEN.update();
}
animateTweens();

// Initializer
window.addEventListener('DOMContentLoaded', () => {
    battleScene = new WarzoneBattleScene('webgl-container');
});
