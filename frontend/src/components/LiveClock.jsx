import { useState, useEffect } from 'react';

function LiveClock() {
    const [now, setNow] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    // Format as UTC
    const utcDate = now.toLocaleDateString('en-GB', {
        timeZone: 'UTC',
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });

    const utcTime = now.toLocaleTimeString('en-GB', {
        timeZone: 'UTC',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    });

    return (
        <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '8px 16px',
            background: 'rgba(0,0,0,0.2)',
            borderRadius: '8px',
            fontSize: '0.9rem',
            color: 'white'
        }}>
            <span style={{ opacity: 0.8 }}>📅 {utcDate}</span>
            <span style={{ fontWeight: 'bold', fontFamily: 'monospace', fontSize: '1rem' }}>
                🕐 {utcTime} UTC
            </span>
        </div>
    );
}

export default LiveClock;
