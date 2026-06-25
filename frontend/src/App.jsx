import React, { useState, useEffect, useRef, useCallback } from 'react';
import HomePage from './pages/HomePage.jsx';
import ImagePreview from './components/ImagePreview.jsx';

// SVG Icons
const HomeIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>;
const UploadIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;
const PipelineIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>;
const LightningIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>;
const BrainIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96-.44 2.5 2.5 0 0 1 0-3.12 3.001 3.001 0 0 1 0-3.88 2.5 2.5 0 0 1 0-3.12A2.5 2.5 0 0 1 9.5 2z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96-.44 2.5 2.5 0 0 0 0-3.12 3.001 3.001 0 0 0 0-3.88 2.5 2.5 0 0 0 0-3.12A2.5 2.5 0 0 0 14.5 2z"/></svg>;
const EyeIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>;
const GridIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>;
const ChartIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>;
const RefreshIcon = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>;
const PlayIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>;
const PauseIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>;
const StepIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="5 4 15 12 5 20"/><line x1="19" y1="5" x2="19" y2="19"/></svg>;

function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [backendStatus, setBackendStatus] = useState('offline');
  const [fileObject, setFileObject] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Parameters
  const [timesteps, setTimesteps] = useState(10);
  const [threshold, setThreshold] = useState(1.0);
  const [leakRate, setLeakRate] = useState(0.2);

  // Simulation results
  const [results, setResults] = useState(null);

  // Visualization variables
  const [selectedTraceIdx, setSelectedTraceIdx] = useState(5); // Center pixel default
  const [simulationStep, setSimulationStep] = useState(0);
  const [simulationPlaying, setSimulationPlaying] = useState(false);
  const [sliderPosition, setSliderPosition] = useState(50);
  const [activePipelineNode, setActivePipelineNode] = useState(0);
  const resultPages = ['pipeline', 'encoding', 'snn', 'edge', 'comparison', 'metrics'];

  const containerRef = useRef(null);
  const isDragging = useRef(false);
  const animationIntervalRef = useRef(null);

  // Check backend health
  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch('/api/health');
        if (res.ok) {
          setBackendStatus('online');
        } else {
          setBackendStatus('offline');
        }
      } catch (err) {
        setBackendStatus('offline');
      }
    };
    checkHealth();
    // Poll health every 10 seconds
    const interval = setInterval(checkHealth, 10000);
    return () => clearInterval(interval);
  }, []);

  // Handle Play/Pause of SNN Simulation
  useEffect(() => {
    if (simulationPlaying) {
      animationIntervalRef.current = setInterval(() => {
        setSimulationStep((prev) => {
          if (prev >= timesteps - 1) {
            return 0; // Loop simulation
          }
          return prev + 1;
        });
      }, 800);
    } else {
      if (animationIntervalRef.current) {
        clearInterval(animationIntervalRef.current);
      }
    }
    return () => {
      if (animationIntervalRef.current) {
        clearInterval(animationIntervalRef.current);
      }
    };
  }, [simulationPlaying, timesteps]);

  // Synthetic image generator helper
  const handleSyntheticSelect = async (type) => {
    setProcessing(true);
    setErrorMsg('');
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');

      // Black background
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, 256, 256);

      if (type === 'circle') {
        ctx.beginPath();
        ctx.arc(128, 128, 64, 0, 2 * Math.PI);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      } else if (type === 'rect') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(64, 64, 128, 128);
      } else if (type === 'pattern') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(45, 45, 75, 75);

        ctx.beginPath();
        ctx.arc(165, 165, 40, 0, 2 * Math.PI);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(175, 45);
        ctx.lineTo(220, 115);
        ctx.lineTo(130, 115);
        ctx.closePath();
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      } else if (type === 'gradient') {
        const grad = ctx.createLinearGradient(0, 0, 256, 256);
        grad.addColorStop(0, '#111111');
        grad.addColorStop(1, '#555555');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);

        ctx.beginPath();
        ctx.arc(128, 128, 60, 0, 2 * Math.PI);
        ctx.fillStyle = '#ffffff';
        ctx.fill();

        // Add random noise
        const imgData = ctx.getImageData(0, 0, 256, 256);
        const data = imgData.data;
        for (let i = 0; i < data.length; i += 4) {
          if (Math.random() < 0.05) {
            const noise = (Math.random() - 0.5) * 60;
            data[i] = Math.min(255, Math.max(0, data[i] + noise));
            data[i+1] = Math.min(255, Math.max(0, data[i+1] + noise));
            data[i+2] = Math.min(255, Math.max(0, data[i+2] + noise));
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }

      canvas.toBlob(async (blob) => {
        const file = new File([blob], `${type}.png`, { type: 'image/png' });
        setFileObject(file);
        setPreviewUrl(canvas.toDataURL());

        // Upload & process directly
        await uploadAndProcess(file);
      }, 'image/png');

    } catch (err) {
      setErrorMsg('Error generating pattern: ' + err.message);
      setProcessing(false);
    }
  };

  // Upload and process image
  const uploadAndProcess = async (fileToUpload) => {
    const file = fileToUpload || fileObject;
    if (!file) {
      setErrorMsg('Please upload an image or select a test pattern first.');
      return;
    }

    setProcessing(true);
    setErrorMsg('');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('timesteps', timesteps);
    formData.append('threshold', threshold);
    formData.append('leak_rate', leakRate);

    try {
      const response = await fetch('/api/process', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to process image');
      }

      const data = await response.json();
      setResults(data);
      // Reset simulation step to start
      setSimulationStep(0);
      setSimulationPlaying(false);

      // Auto move to Pipeline step after success
      setCurrentPage('pipeline');
      setActivePipelineNode(0);
    } catch (err) {
      setErrorMsg(err.message || 'An error occurred during SNN processing.');
    } finally {
      setProcessing(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFileObject(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  // Drag and drop events
  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      setFileObject(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  // Image Slider drag logic
  const handleSliderMove = useCallback((clientX) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(percentage);
  }, []);

  const handleTouchMove = useCallback((e) => {
    if (!isDragging.current) return;
    handleSliderMove(e.touches[0].clientX);
  }, [handleSliderMove]);

  const handleMouseMove = useCallback((e) => {
    if (!isDragging.current) return;
    handleSliderMove(e.clientX);
  }, [handleSliderMove]);

  const handleMouseUp = useCallback(() => {
    isDragging.current = false;
    window.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('mouseup', handleMouseUp);
    window.removeEventListener('touchmove', handleTouchMove);
    window.removeEventListener('touchend', handleMouseUp);
  }, [handleMouseMove, handleTouchMove]);

  const handleMouseDown = useCallback(() => {
    isDragging.current = true;
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchmove', handleTouchMove);
    window.addEventListener('touchend', handleMouseUp);
  }, [handleMouseMove, handleMouseUp, handleTouchMove]);

  const renderNoResults = (title) => (
    <div className="page">
      <div className="glass-card" style={{ textAlign: 'center' }}>
        <h2>{title}</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginTop: '16px' }}>
          No results are available yet. Please upload an image and click <strong>Run Network Engine</strong> on the Upload page.
        </p>
        <button className="btn btn-primary" style={{ marginTop: '24px' }} onClick={() => setCurrentPage('upload')}>
          Go to Upload Page
        </button>
      </div>
    </div>
  );

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <div className="sidebar">
        <div className="logo-container">
          <div className="logo-title">
            <span className="logo-icon"><BrainIcon /></span>
            SNN Edge Detect
          </div>
          <div className="logo-sub">Neuromorphic Vision</div>
        </div>

        <ul className="nav-links">
          <li className={`nav-item ${currentPage === 'home' ? 'active' : ''}`} onClick={() => setCurrentPage('home')}>
            <span className="nav-icon"><HomeIcon /></span> Home Page
          </li>
          <li className={`nav-item ${currentPage === 'upload' ? 'active' : ''}`} onClick={() => setCurrentPage('upload')}>
            <span className="nav-icon"><UploadIcon /></span> Upload Image
          </li>
          <li className={`nav-item ${results ? '' : 'disabled'} ${currentPage === 'pipeline' ? 'active' : ''}`}
              onClick={() => setCurrentPage('pipeline')}>
            <span className="nav-icon"><PipelineIcon /></span> Pipeline Flow
          </li>
          <li className={`nav-item ${results ? '' : 'disabled'} ${currentPage === 'encoding' ? 'active' : ''}`}
              onClick={() => setCurrentPage('encoding')}>
            <span className="nav-icon"><LightningIcon /></span> Spike Encoding
          </li>
          <li className={`nav-item ${results ? '' : 'disabled'} ${currentPage === 'snn' ? 'active' : ''}`}
              onClick={() => setCurrentPage('snn')}>
            <span className="nav-icon"><BrainIcon /></span> SNN Simulation
          </li>
          <li className={`nav-item ${results ? '' : 'disabled'} ${currentPage === 'edge' ? 'active' : ''}`}
              onClick={() => setCurrentPage('edge')}>
            <span className="nav-icon"><EyeIcon /></span> Final Edge Output
          </li>
          <li className={`nav-item ${results ? '' : 'disabled'} ${currentPage === 'comparison' ? 'active' : ''}`}
              onClick={() => setCurrentPage('comparison')}>
            <span className="nav-icon"><GridIcon /></span> Comparisons
          </li>
          <li className={`nav-item ${results ? '' : 'disabled'} ${currentPage === 'metrics' ? 'active' : ''}`}
              onClick={() => setCurrentPage('metrics')}>
            <span className="nav-icon"><ChartIcon /></span> Performance Metrics
          </li>
        </ul>

        <div className="sidebar-footer">
          <div className="status-badge">
            <span className={`status-dot ${backendStatus}`}></span>
            Backend: {backendStatus.toUpperCase()}
          </div>
          <div>GEMINI-3.5-FLASH</div>
          <div style={{fontSize: '0.7rem', marginTop: '6px'}}>DeepMind Advanced AAC</div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="main-content">
        <div className="top-bar">
          <div className="page-title">
            {currentPage === 'home' && "Neuromorphic Vision Dashboard"}
            {currentPage === 'upload' && "Upload & Configure SNN"}
            {currentPage === 'pipeline' && "Image Processing Visualization Flow"}
            {currentPage === 'encoding' && "Spike Encoding Inspector"}
            {currentPage === 'snn' && "Leaky Integrate-and-Fire Simulation"}
            {currentPage === 'edge' && "Original vs SNN Output"}
            {currentPage === 'comparison' && "SNN vs Traditional Algorithms"}
            {currentPage === 'metrics' && "Research Performance Evaluation"}
          </div>
          {results && (
            <div style={{display: 'flex', gap: '16px', fontSize: '0.85rem'}}>
              <span>Size: <strong style={{color: 'var(--color-secondary)'}}>{results.width}x{results.height}px</strong></span>
              <span>Timesteps (T): <strong style={{color: 'var(--color-secondary)'}}>{timesteps}</strong></span>
              <span>Threshold: <strong style={{color: 'var(--color-secondary)'}}>{threshold}</strong></span>
            </div>
          )}
        </div>

        <div className="content-body">
          {errorMsg && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid var(--color-danger)',
              borderRadius: '12px',
              padding: '16px 24px',
              marginBottom: '24px',
              color: '#fca5a5',
              fontSize: '0.9rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <span>{errorMsg}</span>
              <button style={{background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontWeight: 'bold'}} onClick={() => setErrorMsg('')}>×</button>
            </div>
          )}

          {/* PAGE 1: HOME PAGE */}
          {currentPage === 'home' && (
            <HomePage onStart={() => setCurrentPage('upload')} />
          )}

          {/* PAGE 2: UPLOAD IMAGE */}
          {currentPage === 'upload' && (
            <div className="page">
              <div className="grid-2">
                <div className="glass-card">
                  <h2>Select Input Image</h2>
                  <p style={{color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '20px'}}>
                    Choose a geometric pattern to see how the SNN calculates crisp lines, or drag-and-drop a custom image from your filesystem.
                  </p>

                  <div
                    className="upload-zone"
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    onClick={() => document.getElementById('image-uploader').click()}
                  >
                    <div className="upload-icon"><UploadIcon /></div>
                    <div className="upload-text">Drag and drop file here, or click to browse</div>
                    <div className="upload-sub">Supports JPG, PNG (automatically resized to max 256x256)</div>
                    <input
                      type="file"
                      id="image-uploader"
                      className="file-input"
                      accept="image/*"
                      onChange={handleFileUpload}
                    />
                  </div>

                  <h3 style={{fontSize: '1rem', marginTop: '24px', marginBottom: '12px'}}>Synthetic Test Patterns (Recommended)</h3>
                  <div className="demo-images-grid">
                    <button className="demo-image-card" onClick={() => handleSyntheticSelect('circle')}>
                      <div className="demo-label">Circle</div>
                      <div style={{background: 'rgba(255,255,255,0.85)', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '14px'}}>
                        <div style={{width: '40px', height: '40px', borderRadius: '50%', background: '#f8fafc'}}></div>
                      </div>
                    </button>

                    <button className="demo-image-card" onClick={() => handleSyntheticSelect('rect')}>
                      <div className="demo-label">Square</div>
                      <div style={{background: 'rgba(255,255,255,0.85)', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '14px'}}>
                        <div style={{width: '40px', height: '40px', background: '#f8fafc', borderRadius: '10px'}}></div>
                      </div>
                    </button>

                    <button className="demo-image-card" onClick={() => handleSyntheticSelect('pattern')}>
                      <div className="demo-label">Complex Shapes</div>
                      <div style={{background: 'rgba(255,255,255,0.85)', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '14px'}}>
                        <div style={{width: '24px', height: '24px', background: '#f8fafc', marginRight: '4px', borderRadius: '8px'}}></div>
                        <div style={{width: '24px', height: '24px', borderRadius: '50%', background: '#f8fafc', border: '1px solid rgba(167, 139, 250, 0.3)'}}></div>
                      </div>
                    </button>

                    <button className="demo-image-card" onClick={() => handleSyntheticSelect('gradient')}>
                      <div className="demo-label">Noisy Gradient</div>
                      <div style={{background: 'linear-gradient(135deg, rgba(167, 139, 250, 0.12), rgba(125, 211, 252, 0.10))', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '14px'}}>
                        <div style={{width: '30px', height: '30px', borderRadius: '50%', background: '#f8fafc', border: '1px solid rgba(148, 163, 184, 0.3)'}}></div>
                      </div>
                    </button>
                  </div>
                </div>

                <div className="glass-card">
                  <h2>SNN Hyperparameters</h2>

                  <div className="form-group">
                    <div className="form-label">
                      <span>Simulation Timesteps (T)</span>
                      <span className="value">{timesteps} steps</span>
                    </div>
                    <input
                      type="range"
                      className="slider"
                      min="5"
                      max="30"
                      step="1"
                      value={timesteps}
                      onChange={(e) => setTimesteps(parseInt(e.target.value))}
                    />
                    <div style={{fontSize: '0.75rem', color: 'var(--text-muted)'}}>
                      Controls the length of Poisson spike trains. Higher values improve accuracy but take longer to process.
                    </div>
                  </div>

                  <div className="form-group">
                    <div className="form-label">
                      <span>LIF Firing Threshold (θ)</span>
                      <span className="value">{threshold.toFixed(1)}</span>
                    </div>
                    <input
                      type="range"
                      className="slider"
                      min="0.5"
                      max="3.0"
                      step="0.1"
                      value={threshold}
                      onChange={(e) => setThreshold(parseFloat(e.target.value))}
                    />
                    <div style={{fontSize: '0.75rem', color: 'var(--text-muted)'}}>
                      The voltage threshold at which the output neuron fires a spike. Lower thresholds detect softer edges.
                    </div>
                  </div>

                  <div className="form-group">
                    <div className="form-label">
                      <span>LIF Potential Leak Rate (λ)</span>
                      <span className="value">{leakRate.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      className="slider"
                      min="0.00"
                      max="0.80"
                      step="0.05"
                      value={leakRate}
                      onChange={(e) => setLeakRate(parseFloat(e.target.value))}
                    />
                    <div style={{fontSize: '0.75rem', color: 'var(--text-muted)'}}>
                      How fast the membrane potential leaks back to resting potential. Helps filter out single noise spikes.
                    </div>
                  </div>

                  {previewUrl && (
                    <div style={{marginTop: '24px'}}>
                      <div className="form-label" style={{marginBottom: '8px'}}>Selected Image Preview:</div>
                      <ImagePreview src={previewUrl} label="Selected Image Preview" />
                    </div>
                  )}

                  <div style={{marginTop: '30px', display: 'flex', gap: '16px'}}>
                    <button
                      className="btn btn-cyan"
                      style={{flexGrow: 1}}
                      onClick={() => uploadAndProcess()}
                      disabled={processing || !fileObject}
                    >
                      {processing ? (
                        <>
                          <div className="spinner" style={{width: '18px', height: '18px', borderWidth: '2px'}}></div>
                          Processing simulation...
                        </>
                      ) : (
                        <>Run Network Engine</>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PAGE 3: IMAGE PROCESSING PIPELINE */}
          {currentPage === 'pipeline' && (results ? (
            <div className="page">
              <div className="grid-2">
                <div className="glass-card">
                  <h2>Pipeline Flowchart</h2>
                  <p style={{color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '24px'}}>
                    Click on any step of the neuromorphic vision pipeline to view its description and intermediate visual.
                  </p>

                  <div className="flow-container">
                    <div className={`flow-node ${activePipelineNode === 0 ? 'active' : ''}`} onClick={() => setActivePipelineNode(0)}>
                      <div className="flow-node-num">1</div>
                      <div className="flow-node-content">
                        <div className="flow-node-title">Original Image</div>
                        <div className="flow-node-desc">Source RGB intensity frame</div>
                      </div>
                    </div>

                    <div className="flow-arrow">↓</div>

                    <div className={`flow-node ${activePipelineNode === 1 ? 'active' : ''}`} onClick={() => setActivePipelineNode(1)}>
                      <div className="flow-node-num">2</div>
                      <div className="flow-node-content">
                        <div className="flow-node-title">Grayscale Image</div>
                        <div className="flow-node-desc">Normalized single channel map</div>
                      </div>
                    </div>

                    <div className="flow-arrow">↓</div>

                    <div className={`flow-node ${activePipelineNode === 2 ? 'active' : ''}`} onClick={() => setActivePipelineNode(2)}>
                      <div className="flow-node-num">3</div>
                      <div className="flow-node-content">
                        <div className="flow-node-title">Spike Encoding</div>
                        <div className="flow-node-desc">Poisson probability train</div>
                      </div>
                    </div>

                    <div className="flow-arrow">↓</div>

                    <div className={`flow-node ${activePipelineNode === 3 ? 'active' : ''}`} onClick={() => setActivePipelineNode(3)}>
                      <div className="flow-node-num">4</div>
                      <div className="flow-node-content">
                        <div className="flow-node-title">SNN Processing</div>
                        <div className="flow-node-desc">LIF neuron integration</div>
                      </div>
                    </div>

                    <div className="flow-arrow">↓</div>

                    <div className={`flow-node ${activePipelineNode === 4 ? 'active' : ''}`} onClick={() => setActivePipelineNode(4)}>
                      <div className="flow-node-num">5</div>
                      <div className="flow-node-content">
                        <div className="flow-node-title">Edge Output</div>
                        <div className="flow-node-desc">Accumulated spikes map</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="glass-card" style={{display: 'flex', flexDirection: 'column'}}>
                  <h2>Step Visualization & Logic</h2>

                  <div style={{flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center'}}>
                    {activePipelineNode === 0 && (
                      <div style={{textAlign: 'center', width: '100%'}}>
                        <img src={results.original} alt="Original" style={{maxWidth: '100%', maxHeight: '280px', borderRadius: '12px', border: '1px solid var(--card-border)'}} />
                        <h4 style={{marginTop: '16px', color: 'var(--color-secondary)'}}>1. Original RGB Input</h4>
                        <p style={{fontSize: '0.85rem', color: 'var(--text-muted)', padding: '0 20px', marginTop: '8px', lineHeight: '1.5'}}>
                          The original image uploaded or generated. This provides the primary pixel matrix containing red, green, and blue color channels.
                        </p>
                      </div>
                    )}
                    {activePipelineNode === 1 && (
                      <div style={{textAlign: 'center', width: '100%'}}>
                        <img src={results.grayscale} alt="Grayscale" style={{maxWidth: '100%', maxHeight: '280px', borderRadius: '12px', border: '1px solid var(--card-border)'}} />
                        <h4 style={{marginTop: '16px', color: 'var(--color-secondary)'}}>2. Grayscale Conversion</h4>
                        <p style={{fontSize: '0.85rem', color: 'var(--text-muted)', padding: '0 20px', marginTop: '8px', lineHeight: '1.5'}}>
                          Eliminates color chromaticity, isolating luminance values using: $Y = 0.299R + 0.587G + 0.114B$. The values are mapped to $[0, 255]$ and then normalized to $[0, 1]$ for spike rate encoding.
                        </p>
                      </div>
                    )}
                    {activePipelineNode === 2 && (
                      <div style={{textAlign: 'center', width: '100%'}}>
                        <div className="flex-center" style={{height: '200px', flexDirection: 'column', background: 'rgba(249, 250, 251, 0.9)', borderRadius: '18px', border: '1px solid rgba(167, 139, 250, 0.25)', gap: '12px', color: 'var(--text-main)'}}>
                          <div style={{fontSize: '3rem'}}>⚡ ⚡ ⚡</div>
                          <span style={{fontFamily: 'monospace', color: 'var(--color-accent)'}}>Poisson Rate Encoding</span>
                          <span style={{fontSize: '0.8rem', color: 'var(--text-muted)'}}>Pixel 255 = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]</span>
                        </div>
                        <h4 style={{marginTop: '16px', color: 'var(--color-secondary)'}}>3. Spike Train Encoding</h4>
                        <p style={{fontSize: '0.85rem', color: 'var(--text-muted)', padding: '0 20px', marginTop: '8px', lineHeight: '1.5'}}>
                          Converts light intensities into a sequence of binary events (1 or 0) over {timesteps} time steps. Bright pixels generate frequent spikes, mimicking real photoreceptor behaviors in biological retinas.
                        </p>
                        <button className="btn btn-secondary" style={{marginTop: '16px', padding: '6px 16px', fontSize: '0.8rem'}} onClick={() => setCurrentPage('encoding')}>
                          Inspect Spikes Grid
                        </button>
                      </div>
                    )}
                    {activePipelineNode === 3 && (
                      <div style={{textAlign: 'center', width: '100%'}}>
                        <div className="flex-center" style={{height: '200px', flexDirection: 'column', background: 'rgba(249, 250, 251, 0.9)', borderRadius: '18px', border: '1px solid rgba(167, 139, 250, 0.25)', gap: '12px', color: 'var(--text-main)'}}>
                          <div style={{fontSize: '3rem'}}>🧠</div>
                          <span style={{fontFamily: 'monospace', color: 'var(--color-primary)'}}>Leaky Integrate-and-Fire Model</span>
                          <span style={{fontSize: '0.8rem', color: 'var(--text-muted)'}}>V(t) = V(t-1) · (1 - λ) + Isyn(t)</span>
                        </div>
                        <h4 style={{marginTop: '16px', color: 'var(--color-secondary)'}}>4. SNN Receptive Field Processing</h4>
                        <p style={{fontSize: '0.85rem', color: 'var(--text-muted)', padding: '0 20px', marginTop: '8px', lineHeight: '1.5'}}>
                          LIF neurons integrate input spikes through horizontal and vertical 3 × 3 Sobel receptive fields. When the cumulative membrane potential crosses the threshold, it triggers a spike and resets.
                        </p>
                        <button className="btn btn-secondary" style={{marginTop: '16px', padding: '6px 16px', fontSize: '0.8rem'}} onClick={() => setCurrentPage('snn')}>
                          Watch Simulation
                        </button>
                      </div>
                    )}
                    {activePipelineNode === 4 && (
                      <div style={{textAlign: 'center', width: '100%'}}>
                        <img src={results.snn} alt="SNN Edge" style={{maxWidth: '100%', maxHeight: '280px', borderRadius: '12px', border: '1px solid var(--card-border)'}} />
                        <h4 style={{marginTop: '16px', color: 'var(--color-secondary)'}}>5. Final Edge Reconstruction</h4>
                        <p style={{fontSize: '0.85rem', color: 'var(--text-muted)', padding: '0 20px', marginTop: '8px', lineHeight: '1.5'}}>
                          Decodes the binary spiking output of the SNN back to grayscale pixel values by summing up spikes over the simulation steps. High spike frequencies signify strong luminance transitions (edges).
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : renderNoResults('Pipeline Flowchart'))}

          {/* PAGE 4: SPIKE ENCODING VISUALIZATION */}
          {currentPage === 'encoding' && (results ? (
            <div className="page">
              <div className="glass-card">
                <h2>Poisson Rate Spike Encoding</h2>
                <p style={{color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '24px'}}>
                  An SNN processes temporal sequences. Below is the 4 × 4 patch of pixels at the center of the image.
                  Click on any pixel cell in the grid to view how its luminance value (0-255) maps to an electric spike train (lightning bolts ⚡).
                </p>

                <div className="encoding-container">
                  <div className="inspector-grid-container">
                    <div style={{fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', marginBottom: '8px'}}>Center Receptive Patch</div>
                    <div className="inspector-grid" style={{gridTemplateColumns: `repeat(4, 1fr)`}}>
                      {results.traces.map((trace, idx) => (
                        <div
                          key={idx}
                          className={`pixel-cell ${selectedTraceIdx === idx ? 'selected' : ''}`}
                          style={{backgroundColor: `rgb(${trace.intensity}, ${trace.intensity}, ${trace.intensity})`}}
                          onClick={() => setSelectedTraceIdx(idx)}
                        />
                      ))}
                    </div>
                    <div style={{fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '8px'}}>Coordinates: x={results.traces[selectedTraceIdx]?.x}, y={results.traces[selectedTraceIdx]?.y}</div>
                  </div>

                  <div className="spike-train-visualizer">
                    <h3>Pixel Inspector Trace</h3>
                    <div style={{marginTop: '16px', display: 'grid', gridTemplateColumns: '120px 1fr', gap: '16px', alignItems: 'center'}}>
                      <span style={{fontSize: '0.88rem', color: 'var(--text-muted)'}}>Pixel Intensity:</span>
                      <strong>{Math.round(results.traces[selectedTraceIdx]?.intensity)} / 255</strong>

                      <span style={{fontSize: '0.88rem', color: 'var(--text-muted)'}}>Spike Density:</span>
                      <span style={{color: 'var(--color-secondary)', fontWeight: 'bold'}}>
                        {results.traces[selectedTraceIdx]?.input_spikes.reduce((a,b)=>a+b, 0)} spikes over {timesteps} steps
                      </span>

                      <span style={{fontSize: '0.88rem', color: 'var(--text-muted)'}}>Firing Rate:</span>
                      <span style={{fontFamily: 'monospace'}}>
                        {((results.traces[selectedTraceIdx]?.input_spikes.reduce((a,b)=>a+b, 0) / timesteps) * 100).toFixed(1)}%
                      </span>
                    </div>

                    <div style={{marginTop: '24px'}}>
                      <h4>Spike Train Sequence (Poisson Encoding)</h4>
                      <div className="spike-train-line">
                        {results.traces[selectedTraceIdx]?.input_spikes.map((spike, stepIdx) => (
                          <div key={stepIdx} className={`spike-pulse ${spike ? 'active' : 'inactive'}`}>
                            {spike ? '1' : '0'}
                          </div>
                        ))}
                      </div>
                      <div style={{display: 'flex', flexWrap: 'wrap', gap: '8px', minHeight: '30px', alignItems: 'center'}}>
                        {results.traces[selectedTraceIdx]?.input_spikes.map((spike, stepIdx) => (
                          spike ? <span key={stepIdx} className="spike-bolt">⚡</span> : null
                        ))}
                      </div>
                    </div>

                    <div className="glass-card" style={{marginTop: '24px', background: 'rgba(249, 250, 251, 0.8)', borderStyle: 'dashed', borderColor: 'rgba(167, 139, 250, 0.25)', padding: '16px'}}>
                      <h4 style={{fontSize: '0.95rem', color: 'var(--color-secondary)'}}>Theoretical Context</h4>
                      <p style={{fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: '1.4', marginTop: '6px'}}>
                        Poisson encoding generates spikes at random times, where the average firing rate is proportional to the pixel value.
                        <strong> Bright pixels (high values)</strong> result in a dense spike train (more ⚡ signals).
                        <strong> Dark pixels (low values)</strong> yield sparse trains, resulting in silence in SNN processing.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : renderNoResults('Spike Encoding Inspector'))}

          {/* PAGE 5: SNN SIMULATION */}
          {currentPage === 'snn' && (results ? (
            <div className="page">
              <div className="glass-card">
                <h2>Leaky Integrate-and-Fire (LIF) Simulation Model</h2>
                <p style={{color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '24px'}}>
                  Below is the receptive field simulation. We map a 3 × 3 input neuron neighborhood (from our patch)
                  connecting to a <strong>Horizontal Edge LIF Neuron</strong> and a <strong>Vertical Edge LIF Neuron</strong>.
                  Play the simulation to observe spikes propagation, membrane voltage accumulation, and neural firing.
                </p>

                <div className="simulation-network">
                  {/* Receptive Field SVG Network Layout */}
                  <svg width="100%" height="100%" style={{position: 'absolute', top: 0, left: 0}}>
                    {/* Connection Lines from Input Neurons to Output Neurons */}
                    {[...Array(9)].map((_, i) => {
                      const inputX = 150 + (i % 3) * 60;
                      const inputY = 100 + Math.floor(i / 3) * 80;

                      // Horizontal Weights connections
                      const hWeight = [1, 2, 3].includes(i % 3 + 1); // dummy check
                      const isHSpiking = results.traces[i]?.input_spikes[simulationStep] === 1;

                      // Line colors based on Sobel horizontal weights
                      // K_sobel_h = [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]]
                      const hWeights = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
                      const wH = hWeights[i];
                      const isHConnectionActive = isHSpiking && wH !== 0;

                      // Line colors based on Sobel vertical weights
                      // K_sobel_v = [[-1, -2, -1], [0, 0, 0], [1, 2, 1]]
                      const vWeights = [-1, -2, -1, 0, 0, 0, 1, 2, 1];
                      const wV = vWeights[i];
                      const isVConnectionActive = isHSpiking && wV !== 0;

                      return (
                        <g key={i}>
                          {/* Synaptic connection to Horizontal Output */}
                          {wH !== 0 && (
                            <line
                              x1={inputX}
                              y1={inputY}
                              x2={550}
                              y2={150}
                              stroke={isHConnectionActive ? 'var(--color-secondary)' : 'rgba(255,255,255,0.06)'}
                              strokeWidth={Math.abs(wH) * (isHConnectionActive ? 2 : 1)}
                              strokeDasharray={wH < 0 ? '4,4' : 'none'}
                              className={isHConnectionActive ? 'active' : ''}
                              style={{transition: 'stroke 0.2s, stroke-width 0.2s'}}
                            />
                          )}

                          {/* Synaptic connection to Vertical Output */}
                          {wV !== 0 && (
                            <line
                              x1={inputX}
                              y1={inputY}
                              x2={550}
                              y2={270}
                              stroke={isVConnectionActive ? 'var(--color-primary)' : 'rgba(255,255,255,0.06)'}
                              strokeWidth={Math.abs(wV) * (isVConnectionActive ? 2 : 1)}
                              strokeDasharray={wV < 0 ? '4,4' : 'none'}
                              className={isVConnectionActive ? 'active' : ''}
                              style={{transition: 'stroke 0.2s, stroke-width 0.2s'}}
                            />
                          )}
                        </g>
                      );
                    })}

                    {/* Firing indicators */}
                    {results.traces[selectedTraceIdx]?.spikes_h[simulationStep] === 1 && (
                      <circle cx="550" cy="150" r="45" fill="none" stroke="var(--color-accent)" strokeWidth="2" opacity="0.8">
                        <animate attributeName="r" values="30;60;80" dur="0.4s" repeatCount="1"/>
                        <animate attributeName="opacity" values="0.8;0.3;0" dur="0.4s" repeatCount="1"/>
                      </circle>
                    )}
                    {results.traces[selectedTraceIdx]?.spikes_v[simulationStep] === 1 && (
                      <circle cx="550" cy="270" r="45" fill="none" stroke="var(--color-accent)" strokeWidth="2" opacity="0.8">
                        <animate attributeName="r" values="30;60;80" dur="0.4s" repeatCount="1"/>
                        <animate attributeName="opacity" values="0.8;0.3;0" dur="0.4s" repeatCount="1"/>
                      </circle>
                    )}
                  </svg>

                  {/* Input Layer Grid in Receptive Field */}
                  <div style={{position: 'absolute', top: '10px', left: '110px', color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 'bold'}}>
                    INPUT NEURONS (3x3 Subgrid)
                  </div>
                  {[...Array(9)].map((_, i) => {
                    const inputX = 150 + (i % 3) * 60;
                    const inputY = 100 + Math.floor(i / 3) * 80;
                    const isSpiking = results.traces[i]?.input_spikes[simulationStep] === 1;
                    return (
                      <div
                        key={i}
                        className={`neuron-node input ${isSpiking ? 'active' : ''}`}
                        style={{left: `${inputX - 18}px`, top: `${inputY - 18}px`}}
                      >
                        {isSpiking ? '⚡' : 'in'}
                      </div>
                    );
                  })}

                  {/* Output LIF Neurons */}
                  <div style={{position: 'absolute', top: '10px', left: '500px', color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 'bold'}}>
                    OUTPUT LIF NEURONS
                  </div>

                  {/* Horizontal LIF */}
                  <div
                    className={`neuron-node output ${results.traces[selectedTraceIdx]?.spikes_h[simulationStep] === 1 ? 'firing' : ''}`}
                    style={{left: '532px', top: '132px'}}
                  >
                    H
                  </div>
                  <div style={{position: 'absolute', left: '600px', top: '135px', fontSize: '0.8rem'}}>
                    <div>Horizontal Edge Detector</div>
                    <div style={{color: 'var(--color-secondary)', fontFamily: 'monospace'}}>
                      V: {results.traces[selectedTraceIdx]?.potentials_h[simulationStep]?.toFixed(2)}
                    </div>
                  </div>

                  {/* Vertical LIF */}
                  <div
                    className={`neuron-node output ${results.traces[selectedTraceIdx]?.spikes_v[simulationStep] === 1 ? 'firing' : ''}`}
                    style={{left: '532px', top: '252px'}}
                  >
                    V
                  </div>
                  <div style={{position: 'absolute', left: '600px', top: '255px', fontSize: '0.8rem'}}>
                    <div>Vertical Edge Detector</div>
                    <div style={{color: 'var(--color-primary)', fontFamily: 'monospace'}}>
                      V: {results.traces[selectedTraceIdx]?.potentials_v[simulationStep]?.toFixed(2)}
                    </div>
                  </div>
                </div>

                <div className="playback-controls">
                  <button className="btn btn-secondary" onClick={() => setSimulationPlaying(!simulationPlaying)}>
                    {simulationPlaying ? <><PauseIcon /> Pause</> : <><PlayIcon /> Play Simulation</>}
                  </button>

                  <button className="btn btn-secondary" style={{padding: '12px'}} onClick={() => {
                    setSimulationPlaying(false);
                    setSimulationStep((prev) => (prev >= timesteps - 1 ? 0 : prev + 1));
                  }}>
                    <StepIcon />
                  </button>

                  <button className="btn btn-secondary" onClick={() => {
                    setSimulationPlaying(false);
                    setSimulationStep(0);
                  }}>
                    <RefreshIcon /> Reset
                  </button>

                  <input
                    type="range"
                    className="slider timeline-slider"
                    min="0"
                    max={timesteps - 1}
                    value={simulationStep}
                    onChange={(e) => {
                      setSimulationPlaying(false);
                      setSimulationStep(parseInt(e.target.value));
                    }}
                  />

                  <span className="timeline-step">Step {simulationStep + 1} / {timesteps}</span>
                </div>
              </div>

              {/* Dynamic Voltage Chart using Custom SVG */}
              <div className="glass-card">
                <h3>Membrane Voltage Trace (Center Pixel)</h3>
                <p style={{color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '20px'}}>
                  Plots the membrane potential $V(t)$ over the simulation timeframe. If a curve touches the threshold ($V = {threshold.toFixed(1)}$), it triggers an edge spike, and the voltage resets back to $0$.
                </p>

                <div style={{background: 'rgba(255,255,255,0.82)', borderRadius: '16px', border: '1px solid rgba(167, 139, 250, 0.25)', padding: '20px'}}>
                  <svg width="100%" height="220" style={{overflow: 'visible'}}>
                    {/* Grid Lines */}
                    {[0, 0.25, 0.5, 0.75, 1.0].map((val) => {
                      const gridY = 180 - val * 140;
                      return (
                        <g key={val}>
                          <line x1="40" y1={gridY} x2="100%" y2={gridY} stroke="rgba(255,255,255,0.05)" />
                          <text x="5" y={gridY + 4} fill="var(--text-muted)" fontSize="0.75rem">{(val * threshold).toFixed(2)}</text>
                        </g>
                      );
                    })}

                    {/* Time labels */}
                    {[...Array(timesteps)].map((_, idx) => {
                      const gridX = 40 + (idx / (timesteps - 1)) * (900); // map to 900px width max
                      return (
                        <g key={idx}>
                          <line x1={gridX} y1="40" x2={gridX} y2="180" stroke="rgba(255,255,255,0.05)" />
                          <text x={gridX} y="195" fill="var(--text-muted)" fontSize="0.75rem" textAnchor="middle">t={idx + 1}</text>
                        </g>
                      );
                    })}

                    {/* Threshold Line */}
                    <line x1="40" y1={180 - 1.0 * 140} x2="100%" y2={180 - 1.0 * 140} stroke="var(--color-danger)" strokeWidth="1.5" strokeDasharray="5,5" />
                    <text x="100%" y={180 - 1.0 * 140 - 6} fill="var(--color-danger)" fontSize="0.75rem" textAnchor="end">Threshold θ = {threshold.toFixed(1)}</text>

                    {/* Draw Membrane curves */}
                    {results && (() => {
                      const pointsH = results.traces[selectedTraceIdx]?.potentials_h.map((v, tIdx) => {
                        const cx = 40 + (tIdx / (timesteps - 1)) * (900);
                        const cy = 180 - (Math.min(v, threshold) / threshold) * 140;
                        return `${cx},${cy}`;
                      }).join(' ');

                      const pointsV = results.traces[selectedTraceIdx]?.potentials_v.map((v, tIdx) => {
                        const cx = 40 + (tIdx / (timesteps - 1)) * (900);
                        const cy = 180 - (Math.min(v, threshold) / threshold) * 140;
                        return `${cx},${cy}`;
                      }).join(' ');

                      return (
                        <>
                          {/* Horizontal curve */}
                          <polyline fill="none" stroke="var(--color-secondary)" strokeWidth="2.5" points={pointsH} />
                          {/* Vertical curve */}
                          <polyline fill="none" stroke="var(--color-primary)" strokeWidth="2.5" points={pointsV} />

                          {/* Spikes dots on chart */}
                          {results.traces[selectedTraceIdx]?.spikes_h.map((spike, tIdx) => {
                            if (!spike) return null;
                            const cx = 40 + (tIdx / (timesteps - 1)) * (900);
                            return (
                              <g key={`sh-${tIdx}`}>
                                <line x1={cx} y1="40" x2={cx} y2="180" stroke="var(--color-accent)" strokeWidth="1" strokeDasharray="3,3" />
                                <circle cx={cx} cy={180 - 140} r="5" fill="var(--color-accent)" />
                                <text x={cx} y="30" fill="var(--color-accent)" fontSize="0.7rem" textAnchor="middle">⚡ H-Spike</text>
                              </g>
                            );
                          })}

                          {results.traces[selectedTraceIdx]?.spikes_v.map((spike, tIdx) => {
                            if (!spike) return null;
                            const cx = 40 + (tIdx / (timesteps - 1)) * (900);
                            return (
                              <g key={`sv-${tIdx}`}>
                                <line x1={cx} y1="40" x2={cx} y2="180" stroke="var(--color-accent)" strokeWidth="1" strokeDasharray="3,3" />
                                <circle cx={cx} cy={180 - 140} r="5" fill="var(--color-accent)" />
                                <text x={cx} y="30" fill="var(--color-accent)" fontSize="0.7rem" textAnchor="middle">⚡ V-Spike</text>
                              </g>
                            );
                          })}
                        </>
                      );
                    })()}
                  </svg>

                  <div style={{display: 'flex', justifyContent: 'center', gap: '24px', marginTop: '16px', fontSize: '0.85rem'}}>
                    <span style={{display: 'flex', alignItems: 'center', gap: '6px'}}>
                      <span style={{width: '12px', height: '4px', background: 'var(--color-secondary)', display: 'inline-block'}}></span>
                      Horizontal Membrane Potential (H)
                    </span>
                    <span style={{display: 'flex', alignItems: 'center', gap: '6px'}}>
                      <span style={{width: '12px', height: '4px', background: 'var(--color-primary)', display: 'inline-block'}}></span>
                      Vertical Membrane Potential (V)
                    </span>
                    <span style={{display: 'flex', alignItems: 'center', gap: '6px'}}>
                      <span style={{width: '12px', height: '1px', borderTop: '2px dashed var(--color-danger)', display: 'inline-block'}}></span>
                      Threshold
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : renderNoResults('Leaky Integrate-and-Fire Simulation'))}

          {/* PAGE 6: FINAL EDGE DETECTION OUTPUT */}
          {currentPage === 'edge' && (results ? (
            <div className="page">
              <div className="glass-card">
                <h2>Original Image vs SNN Edge Output</h2>
                <p style={{color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '24px'}}>
                  Slide the dividing bar back and forth to inspect the edge boundary mapping computed by the SNN.
                </p>

                <div
                  className="image-slider-container"
                  ref={containerRef}
                >
                  {/* SNN Edge Image */}
                  <img src={results.snn} alt="SNN Edges" className="slider-img" />

                  {/* Original Image Masked */}
                  <div
                    className="slider-img-overlay"
                    style={{width: `${sliderPosition}%`}}
                  >
                    <img
                      src={results.original}
                      alt="Original"
                      style={{width: containerRef.current ? containerRef.current.clientWidth : '100%'}}
                    />
                  </div>

                  {/* Split Handle */}
                  <div
                    className="slider-handle"
                    style={{left: `${sliderPosition}%`}}
                    onMouseDown={handleMouseDown}
                    onTouchStart={handleMouseDown}
                  >
                    <div className="slider-handle-button">↔</div>
                  </div>
                </div>

                <div style={{marginTop: '20px', display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-muted)'}}>
                  <span>← Original Image</span>
                  <span>SNN Edge Output →</span>
                </div>
              </div>
            </div>
          ) : renderNoResults('Original vs SNN Output'))}

          {/* PAGE 7: COMPARISON DASHBOARD */}
          {currentPage === 'comparison' && (results ? (
            <div className="page">
              <div className="glass-card">
                <h2>Edge Detection Algorithm Comparison</h2>
                <p style={{color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '24px'}}>
                  Visual evaluation grid comparing traditional computer vision filters (Sobel, Prewitt, Canny)
                  against our biological Spiking Neural Network (SNN) simulation model.
                </p>

                <div className="comparison-grid">
                  <div className="comparison-card">
                    <div className="comparison-label">Original Image</div>
                    <div className="comparison-image-container">
                      <img src={results.original} alt="Original" />
                    </div>
                    <div style={{fontSize: '0.75rem', color: 'var(--text-muted)', padding: '10px 8px 0'}}>
                      Input intensity map
                    </div>
                  </div>

                  <div className="comparison-card">
                    <div className="comparison-label">Sobel Filter</div>
                    <div className="comparison-image-container">
                      <img src={results.sobel} alt="Sobel" />
                    </div>
                    <div style={{fontSize: '0.75rem', color: 'var(--text-muted)', padding: '10px 8px 0'}}>
                      Gradients on 3x3 kernels
                    </div>
                  </div>

                  <div className="comparison-card">
                    <div className="comparison-label">Prewitt Filter</div>
                    <div className="comparison-image-container">
                      <img src={results.prewitt} alt="Prewitt" />
                    </div>
                    <div style={{fontSize: '0.75rem', color: 'var(--text-muted)', padding: '10px 8px 0'}}>
                      Uniform gradient kernels
                    </div>
                  </div>

                  <div className="comparison-card">
                    <div className="comparison-label">Canny Edge</div>
                    <div className="comparison-image-container">
                      <img src={results.canny} alt="Canny" />
                    </div>
                    <div style={{fontSize: '0.75rem', color: 'var(--text-muted)', padding: '10px 8px 0'}}>
                      Non-maximum suppression
                    </div>
                  </div>

                  <div className="comparison-card" style={{border: '1px solid var(--color-primary)'}}>
                    <div className="comparison-label text-snn">SNN Output</div>
                    <div className="comparison-image-container">
                      <img src={results.snn} alt="SNN" />
                    </div>
                    <div style={{fontSize: '0.75rem', color: 'var(--color-secondary)', padding: '10px 8px 0', fontWeight: 'bold'}}>
                      LIF spike rate decoded
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : renderNoResults('Algorithm Comparison'))}

          {/* PAGE 8: PERFORMANCE METRICS */}
          {currentPage === 'metrics' && (results ? (
            <div className="page">
              <div className="grid-2">
                <div className="glass-card">
                  <h2>Processing Latency (ms)</h2>
                  <p style={{color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '20px'}}>
                    Compares execution runtime. Traditional CPU algorithms run faster than simulating a full temporal SNN in Python,
                    though SNNs operate asymptotically faster and at lower power when deployed on neuromorphic hardware (e.g. Intel Loihi).
                  </p>

                  <div className="chart-container">
                    <div className="chart-bar-row">
                      <span className="chart-label">Sobel</span>
                      <div className="chart-bar-bg">
                        <div className="chart-bar-fill sobel" style={{width: `${Math.min(100, (results.metrics.sobel.time_ms / results.metrics.snn.time_ms) * 100)}%`}}></div>
                      </div>
                      <span className="chart-value">{results.metrics.sobel.time_ms} ms</span>
                    </div>

                    <div className="chart-bar-row">
                      <span className="chart-label">Prewitt</span>
                      <div className="chart-bar-bg">
                        <div className="chart-bar-fill prewitt" style={{width: `${Math.min(100, (results.metrics.prewitt.time_ms / results.metrics.snn.time_ms) * 100)}%`}}></div>
                      </div>
                      <span className="chart-value">{results.metrics.prewitt.time_ms} ms</span>
                    </div>

                    <div className="chart-bar-row">
                      <span className="chart-label">Canny</span>
                      <div className="chart-bar-bg">
                        <div className="chart-bar-fill canny" style={{width: `${Math.min(100, (results.metrics.canny.time_ms / results.metrics.snn.time_ms) * 100)}%`}}></div>
                      </div>
                      <span className="chart-value">{results.metrics.canny.time_ms} ms</span>
                    </div>

                    <div className="chart-bar-row" style={{fontWeight: 'bold'}}>
                      <span className="chart-label" style={{color: 'var(--color-secondary)'}}>SNN (Python)</span>
                      <div className="chart-bar-bg" style={{borderColor: 'var(--color-primary)'}}>
                        <div className="chart-bar-fill snn" style={{width: '100%'}}></div>
                      </div>
                      <span className="chart-value">{results.metrics.snn.time_ms} ms</span>
                    </div>
                  </div>
                </div>

                <div className="glass-card">
                  <h2>Statistical Boundary Metrics</h2>
                  <p style={{color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '20px'}}>
                    Metrics are evaluated against the <strong>Consensus Ground Truth</strong> (edges confirmed by
                    at least two traditional edge filters).
                  </p>

                  <div className="chart-container">
                    <div className="chart-bar-row">
                      <span className="chart-label">Sobel F1</span>
                      <div className="chart-bar-bg">
                        <div className="chart-bar-fill sobel" style={{width: `${results.metrics.sobel.f1}%`}}></div>
                      </div>
                      <span className="chart-value">{results.metrics.sobel.f1}%</span>
                    </div>

                    <div className="chart-bar-row">
                      <span className="chart-label">Prewitt F1</span>
                      <div className="chart-bar-bg">
                        <div className="chart-bar-fill prewitt" style={{width: `${results.metrics.prewitt.f1}%`}}></div>
                      </div>
                      <span className="chart-value">{results.metrics.prewitt.f1}%</span>
                    </div>

                    <div className="chart-bar-row">
                      <span className="chart-label">Canny F1</span>
                      <div className="chart-bar-bg">
                        <div className="chart-bar-fill canny" style={{width: `${results.metrics.canny.f1}%`}}></div>
                      </div>
                      <span className="chart-value">{results.metrics.canny.f1}%</span>
                    </div>

                    <div className="chart-bar-row" style={{fontWeight: 'bold'}}>
                      <span className="chart-label" style={{color: 'var(--color-secondary)'}}>SNN F1</span>
                      <div className="chart-bar-bg" style={{borderColor: 'var(--color-primary)'}}>
                        <div className="chart-bar-fill snn" style={{width: `${results.metrics.snn.f1}%`}}></div>
                      </div>
                      <span className="chart-value">{results.metrics.snn.f1}%</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="glass-card">
                <h2>Boundary Quality Metrics Summary Table</h2>
                <table className="stat-table">
                  <thead>
                    <tr>
                      <th>Algorithm</th>
                      <th>Accuracy</th>
                      <th>Precision</th>
                      <th>Recall</th>
                      <th>F1-Score</th>
                      <th>Latency</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Sobel Filter</td>
                      <td>{results.metrics.sobel.accuracy}%</td>
                      <td>{results.metrics.sobel.precision}%</td>
                      <td>{results.metrics.sobel.recall}%</td>
                      <td>{results.metrics.sobel.f1}%</td>
                      <td>{results.metrics.sobel.time_ms} ms</td>
                    </tr>
                    <tr>
                      <td>Prewitt Filter</td>
                      <td>{results.metrics.prewitt.accuracy}%</td>
                      <td>{results.metrics.prewitt.precision}%</td>
                      <td>{results.metrics.prewitt.recall}%</td>
                      <td>{results.metrics.prewitt.f1}%</td>
                      <td>{results.metrics.prewitt.time_ms} ms</td>
                    </tr>
                    <tr>
                      <td>Canny Edge Detector</td>
                      <td>{results.metrics.canny.accuracy}%</td>
                      <td>{results.metrics.canny.precision}%</td>
                      <td>{results.metrics.canny.recall}%</td>
                      <td>{results.metrics.canny.f1}%</td>
                      <td>{results.metrics.canny.time_ms} ms</td>
                    </tr>
                    <tr style={{background: 'rgba(167, 139, 250, 0.13)', fontWeight: 'bold'}}>
                      <td className="text-snn">Spiking Neural Network (SNN)</td>
                      <td className="text-snn">{results.metrics.snn.accuracy}%</td>
                      <td className="text-snn">{results.metrics.snn.precision}%</td>
                      <td className="text-snn">{results.metrics.snn.recall}%</td>
                      <td className="text-snn">{results.metrics.snn.f1}%</td>
                      <td className="text-snn">{results.metrics.snn.time_ms} ms</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ) : renderNoResults('Performance Metrics'))}
        </div>
      </div>
    </div>
  );
}

export default App;
