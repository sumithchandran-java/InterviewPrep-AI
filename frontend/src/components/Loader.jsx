import React from 'react';

const Loader = ({ message = "Synchronizing..." }) => {
  return (
    <div style={{
      position: 'relative',
      width: '100%',
      height: '100%',
      minHeight: '400px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      background: 'transparent'
    }}>
      {/* Background Longfazers */}
      <div className="longfazers">
        <span></span>
        <span></span>
        <span></span>
        <span></span>
      </div>

      {/* Speeding Character Loader */}
      <div style={{ position: 'relative', width: '150px', height: '100px', marginBottom: '32px' }}>
        <div className="speeder-loader">
          <span>
            <span></span>
            <span></span>
            <span></span>
            <span></span>
          </span>
          <div className="speeder-base">
            <span></span>
            <div className="speeder-face"></div>
          </div>
        </div>
      </div>

      {/* Message and Subtitle */}
      <div style={{ zIndex: 10, textAlign: 'center', marginTop: '16px' }}>
        <h3 style={{
          fontSize: '18px',
          fontWeight: '800',
          letterSpacing: '0.05em',
          background: 'linear-gradient(to right, #fff, var(--text-secondary))',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          textTransform: 'uppercase',
          animation: 'pulse 2s infinite',
          fontFamily: 'Space Grotesk, sans-serif'
        }}>
          {message}
        </h3>
        <p style={{
          color: 'var(--text-muted)',
          fontSize: '11px',
          letterSpacing: '0.2em',
          textTransform: 'uppercase',
          marginTop: '6px',
          fontFamily: 'Outfit, sans-serif'
        }}>
          neural network pipeline loading
        </p>
      </div>
    </div>
  );
};

export default Loader;
