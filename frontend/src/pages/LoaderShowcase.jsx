import React from 'react';
import { useNavigate } from 'react-router-dom';

const LoaderShowcase = () => {
  const navigate = useNavigate();

  return (
    <div className="showcase-wrapper">
      <style>{`
        .showcase-wrapper {
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          background-color: #FDFDFD;
          color: #000000;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          z-index: 9999;
          font-family: 'Outfit', sans-serif;
        }

        .showcase-noise-bg {
          position: absolute;
          inset: 0;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E");
          opacity: 0.03;
          pointer-events: none;
        }

        .showcase-loader {
          position: absolute;
          top: 50%;
          margin-left: -50px;
          left: 50%;
          animation: speeder 0.4s linear infinite;
          z-index: 10;
        }

        .showcase-loader > span {
          height: 5px;
          width: 35px;
          background: #000;
          position: absolute;
          top: -19px;
          left: 60px;
          border-radius: 2px 10px 1px 0;
        }

        .showcase-base span {
          position: absolute;
          width: 0;
          height: 0;
          border-top: 6px solid transparent;
          border-right: 100px solid #000;
          border-bottom: 6px solid transparent;
        }

        .showcase-base span:before {
          content: "";
          height: 22px;
          width: 22px;
          border-radius: 50%;
          background: #000;
          position: absolute;
          right: -110px;
          top: -16px;
        }

        .showcase-base span:after {
          content: "";
          position: absolute;
          width: 0;
          height: 0;
          border-top: 0 solid transparent;
          border-right: 55px solid #000;
          border-bottom: 16px solid transparent;
          top: -16px;
          right: -98px;
        }

        .showcase-face {
          position: absolute;
          height: 12px;
          width: 20px;
          background: #000;
          border-radius: 20px 20px 0 0;
          transform: rotate(-40deg);
          right: -125px;
          top: -15px;
        }

        .showcase-face:after {
          content: "";
          height: 12px;
          width: 12px;
          background: #000;
          right: 4px;
          top: 7px;
          position: absolute;
          transform: rotate(40deg);
          transform-origin: 50% 50%;
          border-radius: 0 0 0 2px;
        }

        .showcase-loader > span > span:nth-child(1),
        .showcase-loader > span > span:nth-child(2),
        .showcase-loader > span > span:nth-child(3),
        .showcase-loader > span > span:nth-child(4) {
          width: 30px;
          height: 1px;
          background: #000;
          position: absolute;
          animation: fazer1 0.2s linear infinite;
        }

        .showcase-loader > span > span:nth-child(2) {
          top: 3px;
          animation: fazer2 0.4s linear infinite;
        }

        .showcase-loader > span > span:nth-child(3) {
          top: 1px;
          animation: fazer3 0.4s linear infinite;
          animation-delay: -1s;
        }

        .showcase-loader > span > span:nth-child(4) {
          top: 4px;
          animation: fazer4 1s linear infinite;
          animation-delay: -1s;
        }

        @keyframes fazer1 {
          0% { left: 0; }
          100% { left: -80px; opacity: 0; }
        }
        @keyframes fazer2 {
          0% { left: 0; }
          100% { left: -100px; opacity: 0; }
        }
        @keyframes fazer3 {
          0% { left: 0; }
          100% { left: -50px; opacity: 0; }
        }
        @keyframes fazer4 {
          0% { left: 0; }
          100% { left: -150px; opacity: 0; }
        }

        @keyframes speeder {
          0% { transform: translate(2px, 1px) rotate(0deg); }
          10% { transform: translate(-1px, -3px) rotate(-1deg); }
          20% { transform: translate(-2px, 0px) rotate(1deg); }
          30% { transform: translate(1px, 2px) rotate(0deg); }
          40% { transform: translate(1px, -1px) rotate(1deg); }
          50% { transform: translate(-1px, 3px) rotate(-1deg); }
          60% { transform: translate(-1px, 1px) rotate(0deg); }
          70% { transform: translate(3px, 1px) rotate(-1deg); }
          80% { transform: translate(-2px, -1px) rotate(1deg); }
          90% { transform: translate(2px, 1px) rotate(0deg); }
          100% { transform: translate(1px, -2px) rotate(-1deg); }
        }

        .showcase-longfazers {
          position: absolute;
          width: 100%;
          height: 100%;
          overflow: hidden;
          pointer-events: none;
        }

        .showcase-longfazers span {
          position: absolute;
          height: 2px;
          width: 20%;
          background: #000;
          opacity: 0.1;
        }

        .showcase-longfazers span:nth-child(1) {
          top: 20%;
          animation: lf 0.6s linear infinite;
          animation-delay: -5s;
        }

        .showcase-longfazers span:nth-child(2) {
          top: 40%;
          animation: lf2 0.8s linear infinite;
          animation-delay: -1s;
        }

        .showcase-longfazers span:nth-child(3) {
          top: 60%;
          animation: lf3 0.6s linear infinite;
        }

        .showcase-longfazers span:nth-child(4) {
          top: 80%;
          animation: lf4 0.5s linear infinite;
          animation-delay: -3s;
        }

        @keyframes lf { 0% { left: 200%; } 100% { left: -200%; opacity: 0; } }
        @keyframes lf2 { 0% { left: 200%; } 100% { left: -200%; opacity: 0; } }
        @keyframes lf3 { 0% { left: 200%; } 100% { left: -100%; opacity: 0; } }
        @keyframes lf4 { 0% { left: 200%; } 100% { left: -100%; opacity: 0; } }

        @keyframes showcase-progress {
          0% { transform: translateX(-100%); }
          50% { transform: translateX(50%); }
          100% { transform: translateX(200%); }
        }

        .showcase-font-outfit { font-family: 'Outfit', sans-serif; }
        .showcase-font-space { font-family: 'Space Grotesk', sans-serif; }
      `}</style>

      {/* Background Texture */}
      <div className="showcase-noise-bg"></div>

      {/* Long Fazers Background */}
      <div className="showcase-longfazers">
        <span></span>
        <span></span>
        <span></span>
        <span></span>
      </div>

      {/* Close/Back Button */}
      <button 
        onClick={() => navigate(-1)} 
        style={{
          position: 'absolute',
          top: '24px',
          right: '24px',
          background: '#000000',
          color: '#ffffff',
          border: 'none',
          padding: '8px 16px',
          borderRadius: '4px',
          cursor: 'pointer',
          fontFamily: 'Space Grotesk, sans-serif',
          fontSize: '12px',
          fontWeight: 'bold',
          zIndex: 100,
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}
      >
        BACK TO PLATFORM
      </button>

      {/* Loader Component Container */}
      <div style={{ position: 'relative', width: '100%', maxWidth: '600px', height: '400px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="showcase-loader">
          <span>
            <span></span>
            <span></span>
            <span></span>
            <span></span>
          </span>
          <div className="showcase-base">
            <span></span>
            <div className="showcase-face"></div>
          </div>
        </div>
      </div>

      {/* Content Overlay */}
      <div style={{ zIndex: 20, textAlign: 'center', marginTop: '32px' }} className="space-y-4">
        <h1 className="showcase-font-space" style={{ fontSize: '36px', fontWeight: 'bold', letterSpacing: '-0.02em', textTransform: 'uppercase', color: '#000000', animation: 'pulse 2s infinite' }}>
          Processing Request
        </h1>
        <p className="showcase-font-outfit" style={{ color: '#9CA3AF', fontWeight: '300', letterSpacing: '0.15em', textTransform: 'uppercase', fontSize: '12px' }}>
          Synchronizing with global neural networks
        </p>

        {/* Progress Bar Mockup */}
        <div style={{ width: '256px', height: '4px', backgroundColor: '#F3F4F6', borderRadius: '9999px', margin: '48px auto 0 auto', overflow: 'hidden', position: 'relative' }}>
          <div style={{ height: '100%', backgroundColor: '#000000', width: '33.333%', position: 'absolute', left: 0, animation: 'showcase-progress 3s ease-in-out infinite' }}></div>
        </div>
      </div>

      {/* Decorative Elements */}
      <div style={{ position: 'absolute', bottom: '48px', left: '48px', display: 'flex', flexDirection: 'column', gap: '8px', opacity: 0.4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '10px' }} className="showcase-font-space">
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#10B981' }}></span>
          <span style={{ color: '#000000', fontWeight: 'bold' }}>SYSTEMS NOMINAL</span>
        </div>
        <div style={{ fontSize: '10px', color: '#6B7280', textTransform: 'uppercase', letterSpacing: '-0.02em' }} className="showcase-font-outfit">
          X-RAY DELTA 4.0 // VECTOR PROTOCOL
        </div>
      </div>

      <div style={{ position: 'absolute', top: '48px', right: '140px', textAlign: 'right', opacity: 0.4 }}>
        <div style={{ fontSize: '10px', color: '#000000', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.1em' }} className="showcase-font-space">
          LATENCY: 14ms
        </div>
      </div>

      {/* Branding */}
      <div style={{ position: 'absolute', top: '48px', left: '48px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }} onClick={() => navigate('/')}>
          <div style={{ width: '32px', height: '32px', backgroundColor: '#000000', display: 'flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'center' }}>
            <span style={{ color: '#ffffff', fontWeight: 'bold', fontSize: '16px' }}>⚡</span>
          </div>
          <span className="showcase-font-space" style={{ fontSize: '20px', fontWeight: 'bold', letterSpacing: '-0.02em', color: '#000000' }}>VELOCITY</span>
        </div>
      </div>

    </div>
  );
};

export default LoaderShowcase;
