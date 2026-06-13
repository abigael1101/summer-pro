import React from 'react';

export default function HomePage({ onStart }) {
  return (
    <div className="page">
      <div className="glass-card" style={{
        position: 'relative',
        overflow: 'hidden',
        background: 'linear-gradient(135deg, rgba(22, 25, 41, 0.8) 0%, rgba(139, 92, 246, 0.05) 100%)',
        padding: '50px 40px'
      }}>
        <div style={{ maxWidth: '700px' }}>
          <h1 className="hero-title">Designing a Spiking Neural Network for Edge Detection</h1>
          <p className="hero-subtitle">
            A biologically inspired neuromorphic vision system. This project demonstrates how biological neurons compute boundaries by converting
            light intensities into spike trains and integrating them using Leaky Integrate-and-Fire (LIF) models.
          </p>
          <button className="btn btn-primary" onClick={onStart}>
            Start SNN Simulation <span style={{ marginLeft: '6px' }}>→</span>
          </button>
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: '24px' }}>
        <div className="glass-card">
          <h3 style={{ fontSize: '1.2rem', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ color: 'var(--color-secondary)' }}>👁️</span> What is Edge Detection?
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: '1.6' }}>
            Edge detection identifies boundaries of objects in an image. Traditional methods like Sobel, Prewitt, and Canny use gradient computation to detect
            sharp intensity changes across the image.
          </p>
        </div>

        <div className="glass-card">
          <h3 style={{ fontSize: '1.2rem', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ color: 'var(--color-primary)' }}>⚡</span> What is a Spiking Neural Network (SNN)?
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: '1.6' }}>
            SNNs are bio-inspired networks that transmit information as discrete spikes over time. This event-driven processing is closer to how real
            brains compute sensory information and can be more efficient than traditional continuous neural networks.
          </p>
        </div>
      </div>

      <div className="glass-card" style={{ marginTop: '24px' }}>
        <h2>Project Information & Objectives</h2>
        <div className="grid-3">
          <div className="feature-card">
            <div className="feature-icon">🎯</div>
            <h4 className="feature-title">Objective</h4>
            <p className="feature-desc">Build a neuromorphic edge detector using LIF neuron dynamics.</p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">💡</div>
            <h4 className="feature-title">Spike Encoding</h4>
            <p className="feature-desc">Convert grayscale intensities into Poisson spike trains for temporal SNN input.</p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">📊</div>
            <h4 className="feature-title">Benchmark</h4>
            <p className="feature-desc">Compare SNN output against Sobel, Prewitt, and Canny detectors.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
