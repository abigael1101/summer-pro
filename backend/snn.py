import cv2
import numpy as np
from .edge_detection import K_sobel_h, K_sobel_v, K_prewitt_h, K_prewitt_v, run_traditional, evaluate_metrics
from .encoder import poisson_spike_encoding


class SNNEngine:
    def __init__(self):
        self.K_sobel_h = K_sobel_h
        self.K_sobel_v = K_sobel_v
        self.K_prewitt_h = K_prewitt_h
        self.K_prewitt_v = K_prewitt_v

    def run_snn(self, img_gray, timesteps=10, threshold=1.0, leak_rate=0.2, patch_size=4):
        h, w = img_gray.shape
        input_spikes = poisson_spike_encoding(img_gray, timesteps)

        V_h = np.zeros((h, w), dtype=np.float32)
        V_v = np.zeros((h, w), dtype=np.float32)
        spike_count_h = np.zeros((h, w), dtype=np.float32)
        spike_count_v = np.zeros((h, w), dtype=np.float32)

        start_y = max(0, h // 2 - patch_size // 2)
        start_x = max(0, w // 2 - patch_size // 2)
        end_y = min(h, start_y + patch_size)
        end_x = min(w, start_x + patch_size)

        traces = []
        for py in range(start_y, end_y):
            for px in range(start_x, end_x):
                traces.append({
                    "y": py,
                    "x": px,
                    "intensity": float(img_gray[py, px]),
                    "input_spikes": [],
                    "potentials_h": [],
                    "potentials_v": [],
                    "spikes_h": [],
                    "spikes_v": []
                })

        beta = 1.0 - leak_rate

        for t in range(timesteps):
            S_in = input_spikes[t]
            I_h = cv2.filter2D(S_in, -1, self.K_sobel_h)
            I_v = cv2.filter2D(S_in, -1, self.K_sobel_v)
            I_h_abs = np.abs(I_h)
            I_v_abs = np.abs(I_v)

            V_h = V_h * beta + I_h_abs
            V_v = V_v * beta + I_v_abs

            S_h = (V_h >= threshold).astype(np.float32)
            S_v = (V_v >= threshold).astype(np.float32)

            spike_count_h += S_h
            spike_count_v += S_v

            trace_idx = 0
            for py in range(start_y, end_y):
                for px in range(start_x, end_x):
                    traces[trace_idx]["input_spikes"].append(int(S_in[py, px]))
                    traces[trace_idx]["potentials_h"].append(float(V_h[py, px]))
                    traces[trace_idx]["potentials_v"].append(float(V_v[py, px]))
                    traces[trace_idx]["spikes_h"].append(int(S_h[py, px]))
                    traces[trace_idx]["spikes_v"].append(int(S_v[py, px]))
                    trace_idx += 1

            V_h[S_h > 0] = 0.0
            V_v[S_v > 0] = 0.0

        combined_spikes = spike_count_h + spike_count_v
        max_possible = 2.0 * timesteps
        snn_edge = (combined_spikes / max_possible * 255.0).astype(np.uint8) if max_possible > 0 else np.zeros_like(img_gray)
        return snn_edge, traces

    def run_traditional(self, img_gray):
        return run_traditional(img_gray)

    def evaluate_metrics(self, img_gray, snn_edge, sobel_edge, prewitt_edge, canny_edge):
        return evaluate_metrics(img_gray, snn_edge, sobel_edge, prewitt_edge, canny_edge)
