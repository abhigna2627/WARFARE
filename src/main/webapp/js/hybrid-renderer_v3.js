/**
 * WARZONE: The Final Clash - Hybrid WebGL Rendering Engine, illustrated 2D Sprites & Particles
 * Author: Antigravity Agent
 * 
 * Features:
 * 1. illustrated 2D Sprites: Loads custom PNG illustrations of the volcanic demon and ninja warrior.
 * 2. Background: Erupting Volcanic Sky backdrop (custom GLSL BackgroundShader).
 * 3. Particle Engine: Real-time 2D/3D physics-based fire & cyber sparks and explosions.
 * 4. Volcanic Bomb: Demonic fireball projectile launched during counters that detonates on impact.
 * 5. Slash Crescent & Shockwaves: Glowing sword sweeps and expanding shockwave rings on hits.
 */

let battleScene;

class Particle {
    constructor(scene, position, velocity, color, size, maxLife) {
        this.scene = scene;
        this.velocity = velocity;
        this.maxLife = maxLife;
        this.life = maxLife;

        const geo = new THREE.BoxGeometry(size, size, size);
        const mat = new THREE.MeshBasicMaterial({
            color: color,
            transparent: true,
            opacity: 1.0,
            blending: THREE.AdditiveBlending
        });
        
        this.mesh = new THREE.Mesh(geo, mat);
        this.mesh.position.copy(position);
        this.scene.add(this.mesh);
    }

    update(delta) {
        this.mesh.position.addScaledVector(this.velocity, delta);
        this.life -= delta;
        if (this.mesh.material) {
            this.mesh.material.opacity = Math.max(0, this.life / this.maxLife);
        }
        return this.life <= 0;
    }

    destroy() {
        this.scene.remove(this.mesh);
        this.mesh.geometry.dispose();
        this.mesh.material.dispose();
    }
}

class WarzoneBattleScene {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) return;

        this.width = this.container.clientWidth || 800;
        this.height = this.container.clientHeight || 380;

        this.clock = new THREE.Clock();
        this.particles = [];
        
        this.uniforms = {
            u_time: { value: 0.0 },
            u_resolution: { value: new THREE.Vector2(this.width, this.height) }
        };

        this.initThree();
        this.loadTextures();
        this.createBackground();
        this.createSplitGrid();
        this.animate();

        window.addEventListener('resize', () => this.onWindowResize());
    }

    initThree() {
        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.FogExp2(0x0a0412, 0.04);

        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(this.width, this.height);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.container.appendChild(this.renderer.domElement);

        this.camera = new THREE.PerspectiveCamera(40, this.width / this.height, 0.1, 100);
        this.camera.position.set(0, 4.5, 11);
        this.camera.lookAt(0, 1.0, 0);

        // Lighting
        const ambientLight = new THREE.AmbientLight(0x35284d, 1.0);
        this.scene.add(ambientLight);

        this.demonLight = new THREE.PointLight(0xff3300, 3.5, 12);
        this.demonLight.position.set(-3, 2, 1);
        this.scene.add(this.demonLight);

        this.ninjaLight = new THREE.PointLight(0x00f0ff, 2.5, 10);
        this.ninjaLight.position.set(3, 1.5, 1);
        this.scene.add(this.ninjaLight);
    }

    loadTextures() {
        // Safe dynamic Context Path loader
        const context = window.contextPath || '';
        const loader = new THREE.TextureLoader();

        this.demonTexture = loader.load(context + '/images/demon.png', () => {
            this.createDemonSprite();
        });
        
        this.ninjaTexture = loader.load(context + '/images/ninja.png', () => {
            this.createNinjaSprite();
        });
    }

    createBackground() {
        const bgVS = `
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `;

        const bgFS = `
            uniform float u_time;
            varying vec2 vUv;

            void main() {
                vec3 skyColor1 = vec3(0.04, 0.02, 0.08); 
                vec3 skyColor2 = vec3(0.18, 0.05, 0.05); 
                vec3 sky = mix(skyColor2, skyColor1, vUv.y);

                float smoke = sin(vUv.x * 12.0 - u_time * 0.4) * cos(vUv.y * 8.0) * 0.08;
                float column = smoothstep(0.1, 0.4, vUv.x + smoke) * smoothstep(0.5, 0.2, vUv.x + smoke);
                sky += vec3(0.1, 0.05, 0.12) * column * (1.0 - vUv.y);

                float baseHeight = 0.35 + 0.05 * sin(vUv.x * 20.0);
                float peakWidth = abs(vUv.x - 0.25);
                float slope = peakWidth * 1.5;
                float volcanoShape = 1.0 - smoothstep(baseHeight - slope, baseHeight - slope + 0.02, vUv.y);
                
                if (peakWidth < 0.04 && vUv.y > baseHeight - 0.06) {
                    volcanoShape = 0.0;
                }

                vec3 mountainColor = vec3(0.06, 0.04, 0.07);
                float lavaFissure = smoothstep(0.015, 0.0, abs(vUv.x - 0.24 - 0.06 * sin(vUv.y * 8.0)) - 0.005);
                vec3 magmaGlow = vec3(1.0, 0.2, 0.0) * lavaFissure * (sin(u_time * 4.0) * 0.25 + 0.75) * 1.5;

                float craterGlow = smoothstep(0.18, 0.0, length(vUv - vec2(0.25, 0.33))) * (sin(u_time * 6.0) * 0.2 + 0.8);
                vec3 eruptionSparks = vec3(1.0, 0.3, 0.0) * craterGlow * 1.8;

                vec3 finalBg = mix(sky, mountainColor + magmaGlow, volcanoShape) + eruptionSparks * (1.0 - volcanoShape);
                gl_FragColor = vec4(finalBg, 1.0);
            }
        `;

        const bgMat = new THREE.ShaderMaterial({
            vertexShader: bgVS,
            fragmentShader: bgFS,
            uniforms: this.uniforms,
            depthWrite: false,
            depthTest: true
        });

        const bgGeo = new THREE.PlaneGeometry(40, 25);
        this.bgMesh = new THREE.Mesh(bgGeo, bgMat);
        this.bgMesh.position.set(0, 5, -12);
        this.scene.add(this.bgMesh);
    }

    createSplitGrid() {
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

        const gridFS = `
            uniform float u_time;
            varying vec2 vUv;
            varying vec3 vWorldPosition;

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
                vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw, x12.zw)), 0.0);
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

                if (splitLine < -0.15) {
                    float noiseVal = snoise(vUv * 16.0 + vec2(u_time * 0.1, 0.0));
                    vec3 rockColor = vec3(0.07, 0.04, 0.05);
                    float lavaVein = smoothstep(0.4, 0.7, noiseVal);
                    vec3 lavaColor = vec3(1.0, 0.2 + 0.35 * sin(u_time * 2.0), 0.0) * (1.3 + 0.4 * noiseVal);
                    
                    vec3 sideColor = mix(rockColor, lavaColor, lavaVein);
                    float gridLine = step(0.97, fract(vUv.x * 20.0)) + step(0.97, fract(vUv.y * 20.0));
                    sideColor += vec3(0.35, 0.05, 0.0) * gridLine;
                    
                    finalColor = vec4(sideColor, 1.0);
                } 
                else if (splitLine > 0.15) {
                    vec2 gridUv = vUv * 20.0;
                    vec2 grid = abs(fract(gridUv - 0.5) - 0.5) / fwidth(gridUv);
                    float line = min(grid.x, grid.y);
                    float lineIntensity = 1.0 - min(line, 1.0);
                    vec3 bgColor = vec3(0.02, 0.02, 0.07);
                    vec3 gridColor = vec3(0.0, 0.9, 1.0) * lineIntensity;
                    float scanline = smoothstep(0.98, 1.0, sin(vUv.y * 45.0 - u_time * 2.5));
                    gridColor += vec3(0.0, 0.75, 1.0) * scanline * 0.45;

                    finalColor = vec4(mix(bgColor, gridColor, lineIntensity + scanline * 0.3), 1.0);
                } 
                else {
                    float factor = (splitLine + 0.15) / 0.3; 
                    vec3 clashColor = mix(vec3(1.0, 0.25, 0.0), vec3(0.0, 0.9, 1.0), factor);
                    float flicker = sin(u_time * 28.0) * 0.2 + 0.8;
                    clashColor *= flicker * 2.2;
                    finalColor = vec4(clashColor, 1.0);
                }

                float depthFade = smoothstep(18.0, 4.0, length(vWorldPosition.yz));
                gl_FragColor = finalColor * depthFade;
            }
        `;

        const gridMat = new THREE.ShaderMaterial({
            vertexShader: gridVS,
            fragmentShader: gridFS,
            uniforms: this.uniforms,
            transparent: true
        });

        const gridGeo = new THREE.PlaneGeometry(32, 32, 20, 20);
        this.gridMesh = new THREE.Mesh(gridGeo, gridMat);
        this.gridMesh.rotation.x = -Math.PI / 2;
        this.gridMesh.position.y = 0;
        this.scene.add(this.gridMesh);
    }

    createDemonSprite() {
        // Vertex Shader with camera alignment (billboard)
        const spriteVS = `
            varying vec2 vUv;
            void main() {
                vUv = uv;
                vec3 cameraRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
                vec3 cameraUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
                vec3 billboardPos = position.x * cameraRight * 2.8 + position.y * cameraUp * 2.8;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(billboardPos, 1.0);
            }
        `;

        // Fragment Shader: Cel shading + Volcanic orange/red outline glow
        const spriteFS = `
            uniform sampler2D u_texture;
            uniform float u_time;
            varying vec2 vUv;

            void main() {
                vec4 texColor = texture2D(u_texture, vUv);
                if (texColor.a < 0.05) {
                    discard;
                }

                float brightness = (texColor.r + texColor.g + texColor.b) / 3.0;
                float celValue = 1.0;
                if (brightness < 0.3) celValue = 0.35;
                else if (brightness < 0.6) celValue = 0.7;
                else celValue = 1.0;

                vec3 baseColor = texColor.rgb * celValue;

                // Thick glowing red/orange outline
                float outlineThickness = 0.006;
                float aLeft   = texture2D(u_texture, vUv + vec2(-outlineThickness, 0.0)).a;
                float aRight  = texture2D(u_texture, vUv + vec2(outlineThickness, 0.0)).a;
                float aUp     = texture2D(u_texture, vUv + vec2(0.0, outlineThickness)).a;
                float aDown   = texture2D(u_texture, vUv + vec2(0.0, -outlineThickness)).a;

                if (aLeft < 0.1 || aRight < 0.1 || aUp < 0.1 || aDown < 0.1) {
                    baseColor = vec3(1.0, 0.2, 0.0) * (sin(u_time * 4.0) * 0.3 + 0.7); // Volcanic glow outline
                }

                gl_FragColor = vec4(baseColor, texColor.a);
            }
        `;

        this.demonMat = new THREE.ShaderMaterial({
            vertexShader: spriteVS,
            fragmentShader: spriteFS,
            uniforms: {
                u_texture: { value: this.demonTexture },
                u_time: this.uniforms.u_time
            },
            transparent: true,
            side: THREE.DoubleSide
        });

        const spriteGeo = new THREE.PlaneGeometry(1, 1);
        this.demonMesh = new THREE.Mesh(spriteGeo, this.demonMat);
        this.demonMesh.position.set(-2.8, 1.5, 0); // Stand on left side
        this.scene.add(this.demonMesh);
    }

    createNinjaSprite() {
        // Vertex Shader with camera alignment (billboard)
        const spriteVS = `
            varying vec2 vUv;
            void main() {
                vUv = uv;
                vec3 cameraRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
                vec3 cameraUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
                vec3 billboardPos = position.x * cameraRight * 2.8 + position.y * cameraUp * 2.8;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(billboardPos, 1.0);
            }
        `;

        // Fragment Shader: Cel shading + Cyber cyan outline glow
        const spriteFS = `
            uniform sampler2D u_texture;
            uniform float u_time;
            varying vec2 vUv;

            void main() {
                vec4 texColor = texture2D(u_texture, vUv);
                if (texColor.a < 0.05) {
                    discard;
                }

                float brightness = (texColor.r + texColor.g + texColor.b) / 3.0;
                float celValue = 1.0;
                if (brightness < 0.3) celValue = 0.35;
                else if (brightness < 0.6) celValue = 0.7;
                else celValue = 1.0;

                vec3 baseColor = texColor.rgb * celValue;

                // Thick glowing cyan outline
                float outlineThickness = 0.006;
                float aLeft   = texture2D(u_texture, vUv + vec2(-outlineThickness, 0.0)).a;
                float aRight  = texture2D(u_texture, vUv + vec2(outlineThickness, 0.0)).a;
                float aUp     = texture2D(u_texture, vUv + vec2(0.0, outlineThickness)).a;
                float aDown   = texture2D(u_texture, vUv + vec2(0.0, -outlineThickness)).a;

                if (aLeft < 0.1 || aRight < 0.1 || aUp < 0.1 || aDown < 0.1) {
                    baseColor = vec3(0.0, 0.9, 1.0) * (sin(u_time * 5.0) * 0.2 + 0.8); // Cyan glow outline
                }

                gl_FragColor = vec4(baseColor, texColor.a);
            }
        `;

        this.ninjaMat = new THREE.ShaderMaterial({
            vertexShader: spriteVS,
            fragmentShader: spriteFS,
            uniforms: {
                u_texture: { value: this.ninjaTexture },
                u_time: this.uniforms.u_time
            },
            transparent: true,
            side: THREE.DoubleSide
        });

        const spriteGeo = new THREE.PlaneGeometry(1, 1);
        this.ninjaMesh = new THREE.Mesh(spriteGeo, this.ninjaMat);
        this.ninjaMesh.position.set(2.8, 1.4, 0); // Stand on right side
        this.scene.add(this.ninjaMesh);
    }

    // --- FLASHY COMBAT VISUALS ---

    spawnSlashArc(position) {
        const slashGeo = new THREE.RingGeometry(0.1, 1.4, 32, 1, 0, Math.PI * 1.5);
        const slashMat = new THREE.MeshBasicMaterial({
            color: 0x00ffff,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 1.0,
            blending: THREE.AdditiveBlending
        });
        const slash = new THREE.Mesh(slashGeo, slashMat);
        slash.position.copy(position);
        
        slash.rotation.set(
            (Math.random() - 0.5) * 0.5,
            (Math.random() - 0.5) * 0.5,
            (Math.random() - 0.5) * Math.PI
        );
        this.scene.add(slash);

        slash.scale.set(0.1, 0.1, 0.1);
        new TWEEN.Tween(slash.scale)
            .to({ x: 1.6, y: 1.6, z: 1.6 }, 160)
            .easing(TWEEN.Easing.Quadratic.Out)
            .start();

        new TWEEN.Tween(slash.material)
            .to({ opacity: 0.0 }, 220)
            .onComplete(() => {
                this.scene.remove(slash);
                slashGeo.dispose();
                slashMat.dispose();
            })
            .start();
    }

    spawnShockwave(position, color) {
        const waveGeo = new THREE.RingGeometry(0.1, 0.2, 32);
        const waveMat = new THREE.MeshBasicMaterial({
            color: color,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 1.0,
            blending: THREE.AdditiveBlending
        });
        const wave = new THREE.Mesh(waveGeo, waveMat);
        wave.position.copy(position);
        wave.position.y = 0.02; 
        wave.rotation.x = -Math.PI / 2; 
        this.scene.add(wave);

        new TWEEN.Tween(wave.scale)
            .to({ x: 14.0, y: 14.0, z: 14.0 }, 400)
            .easing(TWEEN.Easing.Quadratic.Out)
            .start();

        new TWEEN.Tween(wave.material)
            .to({ opacity: 0.0 }, 450)
            .onComplete(() => {
                this.scene.remove(wave);
                waveGeo.dispose();
                waveMat.dispose();
            })
            .start();
    }

    spawnSparks(position, color, count, speed) {
        for (let i = 0; i < count; i++) {
            const velocity = new THREE.Vector3(
                (Math.random() - 0.5) * speed,
                (Math.random() - 0.3) * speed + 2.0,
                (Math.random() - 0.5) * speed
            );
            const size = Math.random() * 0.08 + 0.03;
            const maxLife = Math.random() * 0.7 + 0.4;
            
            const p = new Particle(this.scene, position, velocity, color, size, maxLife);
            this.particles.push(p);
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const delta = this.clock.getDelta();
        const elapsed = this.clock.getElapsedTime();
        this.uniforms.u_time.value = elapsed;

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const isDead = this.particles[i].update(delta);
            if (isDead) {
                this.particles[i].destroy();
                this.particles.splice(i, 1);
            }
        }

        if (this.demonMesh) {
            this.demonMesh.position.y = 1.5 + Math.sin(elapsed * 1.6) * 0.06;
        }

        if (this.ninjaMesh) {
            this.ninjaMesh.position.y = 1.3 + Math.cos(elapsed * 2.0) * 0.04;
        }

        this.camera.position.x = Math.sin(elapsed * 0.3) * 0.4;

        this.renderer.render(this.scene, this.camera);
    }

    onWindowResize() {
        this.width = this.container.clientWidth || 800;
        this.height = this.container.clientHeight || 380;

        this.camera.aspect = this.width / this.height;
        this.camera.updateProjectionMatrix();

        this.renderer.setSize(this.width, this.height);
        this.uniforms.u_resolution.value.set(this.width, this.height);
    }

    triggerAttack(faction) {
        if (faction === 'EARTH_COALITION') {
            this.ninjaStrikeAnimation();
        } else {
            this.demonFirebombAnimation();
        }
    }

    ninjaStrikeAnimation() {
        if (!this.ninjaMesh) return;
        const mesh = this.ninjaMesh;
        const startX = 2.8;
        
        new TWEEN.Tween(mesh.position)
            .to({ x: -1.2, y: 1.6, z: 0.4 }, 180)
            .easing(TWEEN.Easing.Quadratic.Out)
            .onUpdate(() => {
                if (Math.random() > 0.4) {
                    this.spawnSparks(mesh.position, new THREE.Color(0x00f0ff), 3, 1.5);
                }
            })
            .onComplete(() => {
                const targetPos = new THREE.Vector3(-2.8, 1.5, 0);
                
                this.spawnSlashArc(targetPos);
                this.spawnShockwave(new THREE.Vector3(-2.8, 0, 0), new THREE.Color(0x00f0ff));
                this.spawnSparks(targetPos, new THREE.Color(0x00ffff), 25, 4.0);
                this.cameraShake(0.25, 3);

                new TWEEN.Tween(mesh.position)
                    .to({ x: startX, y: 1.3, z: 0 }, 350)
                    .easing(TWEEN.Easing.Exponential.Out)
                    .start();
            })
            .start();

        this.ninjaLight.intensity = 8.0;
        new TWEEN.Tween(this.ninjaLight)
            .to({ intensity: 2.5 }, 500)
            .start();
    }

    demonFirebombAnimation() {
        if (!this.demonMesh) return;
        const demon = this.demonMesh;
        const startY = demon.position.y;

        new TWEEN.Tween(demon.position)
            .to({ y: startY + 0.8 }, 200)
            .easing(TWEEN.Easing.Quadratic.Out)
            .onComplete(() => {
                new TWEEN.Tween(demon.position)
                    .to({ y: startY - 0.2 }, 80)
                    .easing(TWEEN.Easing.Bounce.Out)
                    .onComplete(() => {
                        new TWEEN.Tween(demon.position).to({ y: startY }, 150).start();
                        this.launchVolcanicBomb();
                    })
                    .start();
            })
            .start();
    }

    launchVolcanicBomb() {
        const bombGeo = new THREE.SphereGeometry(0.32, 12, 12);
        const bombMat = new THREE.MeshBasicMaterial({
            color: 0xff3300,
            transparent: true,
            blending: THREE.AdditiveBlending
        });
        const bomb = new THREE.Mesh(bombGeo, bombMat);
        bomb.position.set(-2.0, 1.6, 0.5);
        this.scene.add(bomb);

        const targetPos = new THREE.Vector3(2.8, 1.3, 0);
        new TWEEN.Tween(bomb.position)
            .to({ x: targetPos.x, y: targetPos.y, z: targetPos.z }, 450)
            .easing(TWEEN.Easing.Quadratic.In)
            .onUpdate(() => {
                this.spawnSparks(bomb.position, new THREE.Color(0xffaa00), 3, 0.9);
            })
            .onComplete(() => {
                this.spawnSparks(targetPos, new THREE.Color(0xff2200), 55, 6.5);
                this.spawnShockwave(new THREE.Vector3(2.8, 0, 0), new THREE.Color(0xff5500));
                this.cameraShake(0.45, 5);

                this.scene.remove(bomb);
                bombGeo.dispose();
                bombMat.dispose();
            })
            .start();
    }

    cameraShake(intensity, count) {
        const cam = this.camera;
        const startX = cam.position.x;
        const startY = cam.position.y;
        
        new TWEEN.Tween(cam.position)
            .to({ x: startX + intensity, y: startY + intensity * 0.75 }, 40)
            .yoyo(true)
            .repeat(count)
            .onComplete(() => {
                cam.position.set(startX, startY, 11);
            })
            .start();
    }
}

function animateTweens() {
    requestAnimationFrame(animateTweens);
    TWEEN.update();
}
animateTweens();

window.addEventListener('DOMContentLoaded', () => {
    battleScene = new WarzoneBattleScene('webgl-container');
});
