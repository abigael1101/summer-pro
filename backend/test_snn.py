import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parent.parent))

import numpy as np
from backend.snn import SNNEngine

def test_snn_engine():
    engine = SNNEngine()

    # Create a simple mock image (100x100 grayscale)
    # A black image with a white vertical stripe in the middle
    img = np.zeros((100, 100), dtype=np.uint8)
    img[:, 40:60] = 255

    print("Testing SNNEngine.run_snn...")
    snn_edge, traces = engine.run_snn(img, timesteps=10, threshold=1.0, leak_rate=0.2)

    assert snn_edge.shape == (100, 100), f"Expected shape (100,100), got {snn_edge.shape}"
    assert len(traces) == 16, f"Expected 16 patch traces for a 4x4 default patch, got {len(traces)}"
    print("✓ run_snn successful!")

    print("Testing SNNEngine.run_traditional...")
    sobel, prewitt, canny = engine.run_traditional(img)
    assert sobel.shape == (100, 100)
    assert prewitt.shape == (100, 100)
    assert canny.shape == (100, 100)
    print("✓ run_traditional successful!")

    print("Testing SNNEngine.evaluate_metrics...")
    metrics = engine.evaluate_metrics(img, snn_edge, sobel, prewitt, canny)
    for algo in ["snn", "sobel", "prewitt", "canny"]:
        assert algo in metrics
        for metric in ["accuracy", "precision", "recall", "f1"]:
            assert metric in metrics[algo]
    print("✓ evaluate_metrics successful!")
    print("\nAll engine tests passed successfully!")

if __name__ == "__main__":
    test_snn_engine()
