import { useRef } from 'react';
import { useGLTF } from '@react-three/drei';

function Cappuccino3D(props) {
    const group = useRef();
    const { scene } = useGLTF('/models/cup_of_cappuccino.glb');

    return (
        <group ref={group} {...props} dispose={null}>
            <primitive object={scene} />
        </group>
    );
}

useGLTF.preload('/models/cup_of_cappuccino.glb');

export default Cappuccino3D;
