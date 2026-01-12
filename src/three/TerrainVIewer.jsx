import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export default function TerrainViewer({ 
    rainIntensity = 0, 
    windSpeed = 0,
    snowIntensity = 0,
}) {
    const mountRef = useRef(null);
    const rainRef = useRef(rainIntensity);
    const windSpeedRef = useRef(windSpeed);
    const snowRef = useRef(snowIntensity);

    useEffect(() => {
        rainRef.current = rainIntensity;
    }, [rainIntensity]);

    useEffect(() => {
        windSpeedRef.current = windSpeed;
    }, [windSpeed]);

    useEffect(() => {
        snowRef.current = snowIntensity;
    }, [snowIntensity]);

    useEffect(() => {
        const mount = mountRef.current;
        if (!mount) return;


        mount.innerHTML = "";

        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setPixelRatio(window.devicePixelRatio);
        renderer.setSize(mount.clientWidth, mount.clientHeight);
        mount.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const bg = new THREE.Color(0x111111);
        scene.background = bg;
        scene.fog = new THREE.FogExp2(0x0b1220, 0.03);

        const camera = new THREE.PerspectiveCamera(
            45,
            mount.clientWidth / mount.clientHeight,
            0.1,
            100
        );

        const light = new THREE.DirectionalLight(0xffffff, 3);
        light.position.set(3, 5, 2);
        scene.add(light);

        const ambient = new THREE.AmbientLight(0xffffff, 1.2);
        scene.add(ambient);

        const RANGE_XZ = 14;
        const TOP_Y = 10;
        const BOTTOM_Y = -2;

        //============= 비 파티클
        const MAX_DROPS = 3000;

        const rainGeo = new THREE.BufferGeometry();
        const rainPositions = new Float32Array(MAX_DROPS * 3);

        for (let i = 0; i < MAX_DROPS; i++) {
            const k = i * 3;
            rainPositions[k + 0] = (Math.random() - 0.5) * RANGE_XZ;
            rainPositions[k + 1] = Math.random() * (TOP_Y - BOTTOM_Y) + BOTTOM_Y;
            rainPositions[k + 2] = (Math.random() - 0.5) * RANGE_XZ;
        }

        rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
        rainGeo.setDrawRange(0, 0);

        const rainMat = new THREE.PointsMaterial({
            size: 0.03,
            transparent: true,
            opacity: 0.7,
            depthWrite: false,
        });

        const rain = new THREE.Points(rainGeo, rainMat);
        scene.add(rain);
        //============= 비 파티클==

        //============= 눈 파티클
        const MAX_SNOW = 2000;
        const snowGeo = new THREE.BufferGeometry();
        const snowPositions = new Float32Array(MAX_SNOW * 3);
        const snowVelocities = new Float32Array(MAX_SNOW);

        for (let i = 0; i < MAX_SNOW; i ++) {
            const k = i * 3;
            snowPositions[k + 0] = (Math.random() - 0.5) * RANGE_XZ;
            snowPositions[k + 1] = Math.random() * (TOP_Y - BOTTOM_Y) + BOTTOM_Y;
            snowPositions[k + 2] = (Math.random() - 0.5) * RANGE_XZ;
            snowVelocities[i] = 0.5 + Math.random() * 0.5;
        }

        snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
        snowGeo.setDrawRange(0, 0);

        const snowMat = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.08,
            transparent: true,
            opacity: 0.9,
            depthWrite: false,
        });

        const snow = new THREE.Points(snowGeo, snowMat);
        scene.add(snow);

        let snowTime = 0;
        //============= 비 파티클==


        //============= GLB 로딩
        const loader = new GLTFLoader();
        let windVaneRoot = null;
        let cupsObject = null;
        let vaneObject = null;
        let rotorGroup = null;
        let disposed = false;

        loader.load(
            "/models/windvane_test.glb",
            (gltf) => {
                if (disposed) return;

                windVaneRoot = gltf.scene;
                windVaneRoot.scale.set(10, 10, 10);

                // cups와 vane 찾기
                windVaneRoot.traverse((child) => {
                    const name = child.name.toLowerCase();
                    
                    if (!cupsObject && name === "cups") {
                        cupsObject = child;
                    }
                    if (!vaneObject && name === "vane") {
                        vaneObject = child;
                    }
                });

                // 회전 그룹 생성
                if (cupsObject && vaneObject) {
                    rotorGroup = new THREE.Group();

                    // cups의 월드 위치를 그룹 중심으로 사용
                    const cupsWorldPos = new THREE.Vector3();
                    cupsObject.getWorldPosition(cupsWorldPos);
                    rotorGroup.position.copy(cupsWorldPos);

                    // vane의 월드 위치 저장
                    const vaneWorldPos = new THREE.Vector3();
                    vaneObject.getWorldPosition(vaneWorldPos);

                    // 기존 부모에서 제거
                    if (cupsObject.parent) cupsObject.parent.remove(cupsObject);
                    if (vaneObject.parent) vaneObject.parent.remove(vaneObject);

                    // rotorGroup의 자식으로 추가
                    rotorGroup.add(cupsObject);
                    rotorGroup.add(vaneObject);

                    // 월드 좌표를 그룹 기준 로컬 좌표로 변환
                    rotorGroup.worldToLocal(cupsWorldPos);
                    rotorGroup.worldToLocal(vaneWorldPos);

                    cupsObject.position.copy(cupsWorldPos);
                    vaneObject.position.copy(vaneWorldPos);

                    // rotorGroup을 scene에 추가
                    windVaneRoot.add(rotorGroup);
                }

                scene.add(windVaneRoot);

                // 카메라 위치 설정
                const b = new THREE.Box3().setFromObject(windVaneRoot);
                const size = b.getSize(new THREE.Vector3());
                const center = b.getCenter(new THREE.Vector3());
                const maxDim = Math.max(size.x, size.y, size.z);

                camera.position.set(
                    center.x - 0.1,
                    center.y + maxDim * 0.5,
                    center.z + maxDim * 1.8
                );
                camera.lookAt(center);
            },
            undefined,
            (e) => {
                console.error("GLB load error", e);
            }
        );

        //============= 애니메이션
        let raf = 0;
        const animate = () => {
            const t = Number(rainRef.current) || 0;
            const ws = Number(windSpeedRef.current) || 0;
            const s = Number(snowRef.current) || 0;

            // 비 파티클 업데이트
            const rainVisible = Math.floor(MAX_DROPS * 0.30 * t);
            rainGeo.setDrawRange(0, rainVisible);

            const rainSpeed = 0.03 + 0.25 * t;
            const rainPosAttr = rainGeo.attributes.position;

            for (let i = 0; i < rainVisible; i++) {
                const y = rainPosAttr.getY(i) - rainSpeed;

                if (y < BOTTOM_Y) {
                    rainPosAttr.setY(i, TOP_Y);
                    rainPosAttr.setX(i, (Math.random() - 0.5) * RANGE_XZ);
                    rainPosAttr.setZ(i, (Math.random() - 0.5) * RANGE_XZ);
                } else {
                    rainPosAttr.setY(i, y);
                }
            }

            rainPosAttr.needsUpdate = true;

            //============= 눈 파티클 업데이트
            snowTime += 0.02;
            const snowVisible = Math.floor(MAX_SNOW *  0.40 * s);
            snowGeo.setDrawRange(0, snowVisible);

            const snowBaseSpeed = 0.008 + 0.03 * s;
            const snowPosAttr = snowGeo.attributes.position;

            for (let i = 0; i < snowVisible; i++) {
                let x = snowPosAttr.getX(i);
                let y = snowPosAttr.getY(i);
                let z = snowPosAttr.getZ(i);

                // 낙하
                y -= snowBaseSpeed * snowVelocities[i];

                // 바람에 의한 미세한 이동 (누적되지 않게 작은 값)
                x += (Math.random() - 0.5) * 0.02;
                z += (Math.random() - 0.5) * 0.02;


                // 범위 밖으로 나가면 반대쪽으로
                if (x > RANGE_XZ / 2) x = -RANGE_XZ / 2;
                if (x < -RANGE_XZ / 2) x = RANGE_XZ / 2;
                if (z > RANGE_XZ / 2) z = -RANGE_XZ / 2;
                if (z < -RANGE_XZ / 2) z = RANGE_XZ / 2;

                snowPosAttr.setX(i, x);
                snowPosAttr.setY(i, y);
                snowPosAttr.setZ(i, z);
            }
            snowPosAttr.needsUpdate = true;


            // 풍향풍속계 회전
            if (rotorGroup) {

                const weatherEffect = Math.max(t, s);
                const rotationSpeed = 0.001 + (ws / 10) * 0.1 + weatherEffect * 0.03;
                rotorGroup.rotation.y += rotationSpeed;
            }

            // 안개 및 배경색 업데이트
            const weatherIntensity = Math.max(t, s);
            scene.fog.density = 0.01 + 0.15 * weatherIntensity;

            bg.setHSL(
                0.60 - 0.06 * weatherIntensity,
                0.25 + 0.35 * weatherIntensity,
                0.10 - 0.05 * weatherIntensity,
            );
            scene.background = bg;
            scene.fog.color.copy(bg);

            renderer.render(scene, camera);
            raf = requestAnimationFrame(animate);
        };
        animate();

        //============= 리사이즈 핸들러
        const onResize = () => {
            if (!mount) return;
            camera.aspect = mount.clientWidth / mount.clientHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(mount.clientWidth, mount.clientHeight);
        };
        window.addEventListener("resize", onResize);

        //============= 클린업
        return () => {
            disposed = true;
            cancelAnimationFrame(raf);
            window.removeEventListener("resize", onResize);
            mount.removeChild(renderer.domElement);
            renderer.dispose();
            scene.remove(rain);
            rainGeo.dispose();
            rainMat.dispose();
            scene.remove(snow);
            snowGeo.dispose();
            snowMat.dispose();

        };

    }, []);

    return (
        <div 
            ref={mountRef}
            style={{ 
                width: "100%", 
                height: "80vh", 
                background: `rgba(0,0,0,${0.05 + 0.25 * Math.max(rainIntensity, snowIntensity)})`, 
                overflow: "hidden",
                position: "relative",
            }}
        />
    );
}