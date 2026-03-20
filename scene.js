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
        // White fluffy paws with pink toe beans
        const pawMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1.0 });
        const beanMat = new THREE.MeshStandardMaterial({ color: 0xff88aa, roughness: 0.8 });
        
        const createPaw = () => {
            const group = new THREE.Group();
            
            const pawGeo = new THREE.CapsuleGeometry(0.4, 0.6, 16, 16);
            const paw = new THREE.Mesh(pawGeo, pawMat);
            paw.castShadow = true;
            group.add(paw);

            // Main paw pad (toe bean)
            const padGeo = new THREE.SphereGeometry(0.18, 16, 16);
            const pad = new THREE.Mesh(padGeo, beanMat);
            pad.scale.set(1.2, 1, 0.4);
            pad.position.set(0, -0.2, 0.35);
            pad.rotation.x = -0.2;
            group.add(pad);

            // 4 little toes
            const toeGeo = new THREE.SphereGeometry(0.1, 16, 16);
            const toes = [
                [-0.22, -0.38, 0.32],
                [-0.08, -0.46, 0.32],
                [0.08, -0.46, 0.32],
                [0.22, -0.38, 0.32]
            ];
            
            toes.forEach(pos => {
                const toe = new THREE.Mesh(toeGeo, beanMat);
                toe.scale.set(1, 1, 0.5);
                toe.position.set(...pos);
                toe.rotation.x = -0.2;
                group.add(toe);
            });

            return group;
        };

        this.paws = {
            left: createPaw(),
            right: createPaw()
        };

        // Base positions (hovering in front of camera)
        this.pawBasePos = {
            left: new THREE.Vector3(-1.4, 3.0, 1.5),
            right: new THREE.Vector3(1.4, 3.0, 1.5)
        };

        // Hit positions (on the bongos)
        this.pawHitPos = {
            left: new THREE.Vector3(-1.4, 1.6, 0.2),
            right: new THREE.Vector3(1.4, 1.5, 0.2)
        };

        // Setup left paw
        this.paws.left.position.copy(this.pawBasePos.left);
        this.paws.left.rotation.set(-0.5, 0, 0.2); // Point downwards
        this.paws.left.castShadow = true;
        this.scene.add(this.paws.left);

        // Setup right paw
        this.paws.right.position.copy(this.pawBasePos.right);
        this.paws.right.rotation.set(-0.5, 0, -0.2); // Point downwards
        this.paws.right.castShadow = true;
        this.scene.add(this.paws.right);

        // Animation state
        this.pawStates = {
            left: { hitting: false, progress: 0 },
            right: { hitting: false, progress: 0 }
        };
    }

    resize(w, h) {
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
    }

    triggerHit(side) {
        // Snap immediately to hitting position, then lerp back
        this.pawStates[side].hitting = true;
        this.pawStates[side].progress = 1.0; 
    }

    update(deltaTime) {
        // Animate paws returning to base position
        const returnSpeed = 8.0 * deltaTime; // Adjust for snappiness

        ['left', 'right'].forEach(side => {
            const state = this.pawStates[side];
            const paw = this.paws[side];
            
            if (state.progress > 0) {
                // Decay the hit progress
                state.progress -= returnSpeed;
                if (state.progress < 0) state.progress = 0;
            }

            // Lerp position based on progress
            // progress 1 = hit pos, progress 0 = base pos
            paw.position.lerpVectors(
                this.pawBasePos[side], 
                this.pawHitPos[side], 
                state.progress
            );
            
            // Add a little rotation "bounce"
            paw.rotation.x = -0.5 - (state.progress * 0.4);
        });

        this.renderer.render(this.scene, this.camera);
    }
}