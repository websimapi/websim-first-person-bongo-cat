import * as THREE from 'three';

export class GameScene {
    constructor(container) {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x2a2a35); // Nice dark room color
        
        // Setup Camera (First person view)
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 100);
        this.camera.position.set(0, 3.5, 3.5);
        this.camera.lookAt(0, 1, 0);

        // Setup Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        container.appendChild(this.renderer.domElement);

        this.createLighting();
        this.createEnvironment();
        this.createBongos();
        this.createPaws();
    }

    createLighting() {
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
        this.scene.add(ambientLight);

        const spotLight = new THREE.SpotLight(0xffeeba, 50);
        spotLight.position.set(0, 6, 2);
        spotLight.angle = Math.PI / 4;
        spotLight.penumbra = 0.5;
        spotLight.castShadow = true;
        this.scene.add(spotLight);
    }

    createEnvironment() {
        // Floor
        const floorGeo = new THREE.PlaneGeometry(20, 20);
        const floorMat = new THREE.MeshStandardMaterial({ color: 0x4a3b32, roughness: 0.8 });
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        this.scene.add(floor);

        // Simple walls
        const wallMat = new THREE.MeshStandardMaterial({ color: 0x3a4a5a, roughness: 0.9 });
        const backWall = new THREE.Mesh(new THREE.PlaneGeometry(20, 10), wallMat);
        backWall.position.set(0, 5, -5);
        backWall.receiveShadow = true;
        this.scene.add(backWall);
    }

    createBongos() {
        // Common materials
        const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.7 });
        const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4e4c1, roughness: 0.9 });

        // Left Bongo (Slightly larger)
        const leftGroup = new THREE.Group();
        const leftShell = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.9, 1.5, 32, 1, true), woodMat);
        const leftTop = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.1, 32), skinMat);
        leftTop.position.y = 0.75;
        leftGroup.add(leftShell, leftTop);
        leftGroup.position.set(-1.4, 0.75, 0);
        
        // Tilt slightly towards center
        leftGroup.rotation.z = -0.1;
        leftGroup.rotation.x = 0.2;

        // Right Bongo (Slightly smaller)
        const rightGroup = new THREE.Group();
        const rightShell = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.7, 1.4, 32, 1, true), woodMat);
        const rightTop = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.1, 32), skinMat);
        rightTop.position.y = 0.7;
        rightGroup.add(rightShell, rightTop);
        rightGroup.position.set(1.4, 0.7, 0);

        // Tilt slightly towards center
        rightGroup.rotation.z = 0.1;
        rightGroup.rotation.x = 0.2;

        // Cast shadows
        [leftShell, leftTop, rightShell, rightTop].forEach(mesh => {
            mesh.castShadow = true;
            mesh.receiveShadow = true;
        });

        this.scene.add(leftGroup);
        this.scene.add(rightGroup);
        
        this.bongos = { left: leftGroup, right: rightGroup };
    }

    createPaws() {
        const pawMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
        const beanMat = new THREE.MeshStandardMaterial({ color: 0xff88aa, roughness: 0.7 });
        
        const createPaw = (isLeft) => {
            const group = new THREE.Group();
            
            // Arm connecting to the body
            const armGeo = new THREE.CylinderGeometry(0.35, 0.45, 4, 32);
            const arm = new THREE.Mesh(armGeo, pawMat);
            arm.rotation.x = Math.PI / 2; // Lay flat along local Z
            arm.position.set(0, 0, 2); // Extend backward to Z=4
            arm.castShadow = true;
            group.add(arm);

            // Paw base
            const pawBaseGeo = new THREE.SphereGeometry(0.5, 32, 32);
            const pawBase = new THREE.Mesh(pawBaseGeo, pawMat);
            pawBase.scale.set(1.1, 0.75, 1.1);
            pawBase.castShadow = true;
            group.add(pawBase);

            // 4 Toes
            const toeGeo = new THREE.SphereGeometry(0.18, 32, 32);
            const toeXs = [-0.32, -0.11, 0.11, 0.32];
            const toeZs = [-0.35, -0.45, -0.45, -0.35];
            
            for (let i = 0; i < 4; i++) {
                const toe = new THREE.Mesh(toeGeo, pawMat);
                toe.scale.set(1, 0.8, 1.2);
                toe.position.set(toeXs[i], 0.05, toeZs[i]);
                toe.castShadow = true;
                group.add(toe);

                // Toe beans (underneath toes)
                const bean = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 16), beanMat);
                bean.scale.set(1, 0.4, 1.2);
                bean.position.set(toeXs[i], -0.12, toeZs[i] - 0.02);
                group.add(bean);
            }

            // Main metacarpal pad (big bean underneath)
            const mainBeanGeo = new THREE.SphereGeometry(0.28, 32, 32);
            const mainBean = new THREE.Mesh(mainBeanGeo, beanMat);
            mainBean.scale.set(1.2, 0.4, 1.0);
            mainBean.position.set(0, -0.3, -0.05);
            group.add(mainBean);

            return group;
        };

        this.paws = {
            left: createPaw(true),
            right: createPaw(false)
        };

        this.defaultPawBasePos = {
            left: new THREE.Vector3(-1.4, 2.5, 1.8),
            right: new THREE.Vector3(1.4, 2.5, 1.8)
        };

        // Current resting/tracking positions
        this.pawBasePos = {
            left: this.defaultPawBasePos.left.clone(),
            right: this.defaultPawBasePos.right.clone()
        };

        // Hit positions (contact with bongos)
        this.pawHitPos = {
            left: new THREE.Vector3(-1.35, 1.8, 0.0), // Hits the taller left bongo
            right: new THREE.Vector3(1.35, 1.7, 0.0) // Hits the shorter right bongo
        };

        // Rotations: +X pitches the front of the paw UP.
        this.pawBaseRot = {
            left: new THREE.Euler(0.4, 0.15, 0),
            right: new THREE.Euler(0.4, -0.15, 0)
        };

        this.pawHitRot = {
            left: new THREE.Euler(-0.1, 0.1, 0),
            right: new THREE.Euler(-0.1, -0.1, 0)
        };

        // Setup initial transforms
        ['left', 'right'].forEach(side => {
            this.paws[side].position.copy(this.pawBasePos[side]);
            this.paws[side].rotation.copy(this.pawBaseRot[side]);
            this.scene.add(this.paws[side]);
        });

        // Clap positions
        this.pawClapPos = {
            left: new THREE.Vector3(-0.3, 2.8, 1.0),
            right: new THREE.Vector3(0.3, 2.8, 1.0)
        };

        this.pawClapRot = {
            left: new THREE.Euler(0.8, 0.5, -1.0),
            right: new THREE.Euler(0.8, -0.5, 1.0)
        };

        // Animation state
        this.pawStates = {
            left: { progress: 0, clapProgress: 0 },
            right: { progress: 0, clapProgress: 0 }
        };
    }

    resize(w, h) {
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
    }

    triggerHit(side) {
        // Snap immediately to hitting position, then lerp back
        this.pawStates[side].clapProgress = 0; // Cancel clap if hitting
        this.pawStates[side].progress = 1.0; 
    }

    triggerClap() {
        this.pawStates.left.progress = 0;
        this.pawStates.left.clapProgress = 1.0;
        this.pawStates.right.progress = 0;
        this.pawStates.right.clapProgress = 1.0;
    }

    updateHandTracking(state) {
        ['left', 'right'].forEach(side => {
            const hand = state[side];
            const targetPos = this.pawBasePos[side];
            
            if (hand.present) {
                let mappedX;
                if (side === 'left') {
                    // Left hand x in [0.5, 1.0]. Target around -1.4
                    mappedX = -1.4 - (hand.x - 0.75) * 3.0;
                } else {
                    // Right hand x in [0.0, 0.5]. Target around 1.4
                    mappedX = 1.4 - (hand.x - 0.25) * 3.0;
                }
                
                // Z mapping (forward/backward):
                // hand.y from 0 to 1 -> map to Z from 0.5 to 3.0
                const mappedZ = 1.0 + hand.y * 2.5;

                // Y mapping (height):
                // size from ~0.1 to 0.25 -> map to Y from 3.5 down to 1.8
                const mappedY = 3.5 - (hand.size * 6.0);
                
                // Smoothly lerp towards hand position to avoid jitter
                targetPos.x += (mappedX - targetPos.x) * 0.2;
                targetPos.y += (Math.max(1.8, mappedY) - targetPos.y) * 0.2;
                targetPos.z += (mappedZ - targetPos.z) * 0.2;
            } else {
                // Return to default resting position if hand lost
                targetPos.lerp(this.defaultPawBasePos[side], 0.05);
            }
        });
    }

    update(deltaTime) {
        // Animate paws returning to base position
        const returnSpeed = 8.0 * deltaTime; // Adjust for snappiness

        ['left', 'right'].forEach(side => {
            const state = this.pawStates[side];
            const paw = this.paws[side];
            
            if (state.progress > 0) {
                state.progress -= returnSpeed;
                if (state.progress < 0) state.progress = 0;
            }
            if (state.clapProgress > 0) {
                state.clapProgress -= returnSpeed * 0.8; // Claps slightly slower to read the motion
                if (state.clapProgress < 0) state.clapProgress = 0;
            }

            if (state.clapProgress > 0) {
                paw.position.lerpVectors(this.pawBasePos[side], this.pawClapPos[side], state.clapProgress);
                paw.rotation.x = THREE.MathUtils.lerp(this.pawBaseRot[side].x, this.pawClapRot[side].x, state.clapProgress);
                paw.rotation.y = THREE.MathUtils.lerp(this.pawBaseRot[side].y, this.pawClapRot[side].y, state.clapProgress);
                paw.rotation.z = THREE.MathUtils.lerp(this.pawBaseRot[side].z, this.pawClapRot[side].z, state.clapProgress);
            } else if (state.progress > 0) {
                const dynamicHitPos = new THREE.Vector3(
                    this.pawBasePos[side].x,
                    this.pawHitPos[side].y,
                    Math.max(0.0, this.pawBasePos[side].z - 0.5)
                );
                paw.position.lerpVectors(this.pawBasePos[side], dynamicHitPos, state.progress);
                paw.rotation.x = THREE.MathUtils.lerp(this.pawBaseRot[side].x, this.pawHitRot[side].x, state.progress);
                paw.rotation.y = THREE.MathUtils.lerp(this.pawBaseRot[side].y, this.pawHitRot[side].y, state.progress);
                paw.rotation.z = THREE.MathUtils.lerp(this.pawBaseRot[side].z, this.pawHitRot[side].z, state.progress);
            } else {
                paw.position.copy(this.pawBasePos[side]);
                paw.rotation.copy(this.pawBaseRot[side]);
            }
        });

        this.renderer.render(this.scene, this.camera);
    }
}