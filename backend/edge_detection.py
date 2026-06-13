import cv2
import numpy as np

K_sobel_h = np.array([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], dtype=np.float32)
K_sobel_v = np.array([[-1, -2, -1], [0, 0, 0], [1, 2, 1]], dtype=np.float32)
K_prewitt_h = np.array([[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]], dtype=np.float32)
K_prewitt_v = np.array([[-1, -1, -1], [0, 0, 0], [1, 1, 1]], dtype=np.float32)


def run_traditional(img_gray):
    sobel_x = cv2.Sobel(img_gray, cv2.CV_64F, 1, 0, ksize=3)
    sobel_y = cv2.Sobel(img_gray, cv2.CV_64F, 0, 1, ksize=3)
    sobel_grad = np.sqrt(sobel_x**2 + sobel_y**2)
    sobel_edge = np.clip(sobel_grad, 0, 255).astype(np.uint8)

    prewitt_x = cv2.filter2D(img_gray.astype(np.float32), -1, K_prewitt_h)
    prewitt_y = cv2.filter2D(img_gray.astype(np.float32), -1, K_prewitt_v)
    prewitt_grad = np.sqrt(prewitt_x**2 + prewitt_y**2)
    prewitt_edge = np.clip(prewitt_grad, 0, 255).astype(np.uint8)

    canny_edge = cv2.Canny(img_gray, 50, 150)

    return sobel_edge, prewitt_edge, canny_edge


def evaluate_metrics(img_gray, snn_edge, sobel_edge, prewitt_edge, canny_edge):
    bin_sobel = (sobel_edge >= 50).astype(np.uint8)
    bin_prewitt = (prewitt_edge >= 50).astype(np.uint8)
    bin_canny = (canny_edge >= 127).astype(np.uint8)
    bin_snn = (snn_edge >= 30).astype(np.uint8)

    ground_truth = ((bin_sobel + bin_prewitt + bin_canny) >= 2).astype(np.uint8)
    total_pixels = ground_truth.size

    def compute_single(binary_map):
        tp = np.sum((binary_map == 1) & (ground_truth == 1))
        fp = np.sum((binary_map == 1) & (ground_truth == 0))
        fn = np.sum((binary_map == 0) & (ground_truth == 1))
        tn = np.sum((binary_map == 0) & (ground_truth == 0))
        precision = float(tp) / (tp + fp) if (tp + fp) > 0 else 0.0
        recall = float(tp) / (tp + fn) if (tp + fn) > 0 else 0.0
        f1 = 2.0 * precision * recall / (precision + recall) if (precision + recall) > 0 else 0.0
        accuracy = float(tp + tn) / total_pixels
        return {
            "accuracy": round(accuracy * 100, 2),
            "precision": round(precision * 100, 2),
            "recall": round(recall * 100, 2),
            "f1": round(f1 * 100, 2)
        }

    return {
        "sobel": compute_single(bin_sobel),
        "prewitt": compute_single(bin_prewitt),
        "canny": compute_single(bin_canny),
        "snn": compute_single(bin_snn)
    }
