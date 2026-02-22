
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, Center } from '@react-three/drei';
import Burger3D from './Burger3D';
import Cappuccino3D from './Cappuccino3D';

function LandingPage({ onNavigate, currentModel = 'burger' }) {
    return (
        <div className="login-container" style={{ background: 'transparent', position: 'relative', zIndex: 1, pointerEvents: 'none' }}>
            <div className="login-card glow-card" style={{ textAlign: 'center', pointerEvents: 'auto' }}>
                <div>
                    <Canvas camera={{ position: [0, 2, 5], fov: 45 }}>
                        <ambientLight intensity={2} />
                        <spotLight position={[10, 10, 10]} angle={0.3} penumbra={1} intensity={5} />
                        <pointLight position={[-10, -10, -10]} intensity={2} />

                        {currentModel === 'burger' && (
                            <Center>
                                <Burger3D scale={[6, 6, 6]} rotation={[0.5, 0, 0]} />
                            </Center>
                        )}
                        {currentModel === 'cappuccino' && (
                            <Center>
                                <Cappuccino3D scale={[17, 17, 17]} rotation={[0.5, 0, 0]} />
                            </Center>
                        )}

                        <OrbitControls
                            enableZoom={false}
                            autoRotate
                            autoRotateSpeed={4}
                            minPolarAngle={Math.PI / 2}
                            maxPolarAngle={Math.PI / 2}
                            target={[0, 0, 0]}
                        />
                        <Environment preset="city" />
                    </Canvas>
                </div>
                <h1 className="title" style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>
                    Welcome to <span style={{ color: 'var(--primary-color)' }}>DineFlow</span>
                </h1>
                <p style={{ color: 'var(--text-muted)', marginBottom: '3rem', fontSize: '1.2rem' }}>
                    Experience the future of restaurant management.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <button
                        className="btn btn-glow"
                        onClick={() => onNavigate('login')}
                        style={{ padding: '16px', fontSize: '1.1rem' }}
                    >
                        Login
                    </button>

                    <button
                        className="btn btn-secondary"
                        onClick={() => onNavigate('register')}
                        style={{ padding: '16px', fontSize: '1.1rem' }}
                    >
                        Register
                    </button>
                </div>
            </div>
        </div>
    );
}

export default LandingPage;
