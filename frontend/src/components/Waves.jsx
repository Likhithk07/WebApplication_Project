import { useRef, useEffect } from 'react';

class Grad {
    constructor(x, y, z) {
        this.x = x; this.y = y; this.z = z;
    }
    dot2(x, y) { return this.x * x + this.y * y; }
}

const Waves = ({
    lineColor = '#fff',
    backgroundColor = 'transparent',
    waveSpeedX = 0.0125,
    waveSpeedY = 0.01,
    waveAmpX = 40,
    waveAmpY = 20,
    xGap = 12,
    yGap = 36,
    friction = 0.9,
    tension = 0.01,
    maxCursorMove = 100,
    style = {},
}) => {
    const canvasRef = useRef(null);
    const mouse = useRef({ x: -1000, y: -1000, active: false });
    const grid = useRef([]);
    const animationFrameId = useRef(null);
    const time = useRef(0);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        let width, height;
        let lines = [];
        let points = [];

        const init = () => {
            width = canvas.parentElement.clientWidth;
            height = canvas.parentElement.clientHeight;
            canvas.width = width;
            canvas.height = height;

            points = [];
            lines = [];

            // Calculate grid size
            const cols = Math.ceil(width / xGap) + 1;
            const rows = Math.ceil(height / yGap) + 1;

            for (let y = 0; y < rows; y++) {
                const linePoints = [];
                for (let x = 0; x < cols; x++) {
                    const p = {
                        x: x * xGap,
                        y: y * yGap,
                        originX: x * xGap,
                        originY: y * yGap,
                        vx: 0,
                        vy: 0,
                    };
                    linePoints.push(p);
                    points.push(p);
                }
                lines.push(linePoints);
            }
        };

        const update = () => {
            time.current += 1;
            ctx.clearRect(0, 0, width, height);
            ctx.fillStyle = backgroundColor;
            ctx.fillRect(0, 0, width, height);
            ctx.lineWidth = 1;
            ctx.strokeStyle = lineColor;

            points.forEach(p => {
                // Wave movement
                const waveX = Math.sin(p.originX * 0.01 + time.current * waveSpeedX) * waveAmpX;
                const waveY = Math.sin(p.originX * 0.01 + time.current * waveSpeedY) * waveAmpY;

                let targetX = p.originX + waveX;
                let targetY = p.originY + waveY;

                // Mouse interaction
                if (mouse.current.active) {
                    const dx = mouse.current.x - p.x;
                    const dy = mouse.current.y - p.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);

                    if (dist < 200) { // Interaction radius
                        const angle = Math.atan2(dy, dx);
                        // Push away
                        const force = (200 - dist) / 200;
                        const moveDist = force * maxCursorMove;

                        targetX -= Math.cos(angle) * moveDist;
                        targetY -= Math.sin(angle) * moveDist;
                    }
                }

                // Spring physics
                const ax = (targetX - p.x) * tension;
                const ay = (targetY - p.y) * tension;

                p.vx += ax;
                p.vy += ay;

                p.vx *= friction;
                p.vy *= friction;

                p.x += p.vx;
                p.y += p.vy;
            });

            // Draw lines
            lines.forEach(line => {
                ctx.beginPath();
                ctx.moveTo(line[0].x, line[0].y);
                for (let i = 1; i < line.length; i++) {
                    ctx.lineTo(line[i].x, line[i].y);
                }
                ctx.stroke();
            });

            animationFrameId.current = requestAnimationFrame(update);
        };

        const handleResize = () => {
            init();
        };

        const handleMouseMove = (e) => {
            if (canvasRef.current) {
                const rect = canvasRef.current.getBoundingClientRect();
                mouse.current = {
                    x: e.clientX - rect.left,
                    y: e.clientY - rect.top,
                    active: true
                };
            }
        };

        const handleMouseLeave = () => {
            mouse.current.active = false;
        };

        window.addEventListener('resize', handleResize);
        window.addEventListener('mousemove', handleMouseMove);
        // document.addEventListener('mouseleave', handleMouseLeave); 

        init();
        update();

        return () => {
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('mousemove', handleMouseMove);
            // document.removeEventListener('mouseleave', handleMouseLeave);
            cancelAnimationFrame(animationFrameId.current);
        };
    }, [lineColor, backgroundColor, waveSpeedX, waveSpeedY, waveAmpX, waveAmpY, xGap, yGap, friction, tension, maxCursorMove]);

    return <canvas ref={canvasRef} style={{ width: '100%', height: '100%', ...style }} />;
};

export default Waves;
