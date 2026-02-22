import { useRef } from 'react';
import { useGLTF } from '@react-three/drei';

function Burger3D(props) {
    const group = useRef();
    // Load the model
    const { scene } = useGLTF('/models/burger.glb');

    return (
        <group ref={group} {...props} dispose={null}>
            <primitive object={scene} />
        </group>
    );
}

useGLTF.preload('/models/burger.glb');

export default Burger3D;
