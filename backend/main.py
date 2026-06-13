import time
import base64
import numpy as np
import cv2
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from .snn import SNNEngine

app = FastAPI(title="SNN Edge Detection API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

engine = SNNEngine()

def encode_img_to_base64(img_np):
    """Encodes a numpy image (BGR or Grayscale) to a base64 JPEG string."""
    retval, buffer = cv2.imencode('.jpg', img_np)
    if not retval:
        raise ValueError("Could not encode image")
    encoded_bytes = base64.b64encode(buffer)
    return f"data:image/jpeg;base64,{encoded_bytes.decode('utf-8')}"

@app.get("/api/health")
def health():
    return {"status": "ok", "message": "SNN Edge Detection Backend is healthy"}

@app.post("/api/process")
async def process_image(
    file: UploadFile = File(...),
    timesteps: int = Form(10),
    threshold: float = Form(1.0),
    leak_rate: float = Form(0.2)
):
    # Validate parameters
    if timesteps < 1 or timesteps > 100:
        raise HTTPException(status_code=400, detail="Timesteps must be between 1 and 100")
    if threshold <= 0:
        raise HTTPException(status_code=400, detail="Threshold must be greater than 0")
    if leak_rate < 0 or leak_rate > 1:
        raise HTTPException(status_code=400, detail="Leak rate must be between 0 and 1")

    try:
        # Read uploaded image bytes
        contents = await file.read()
        nparr = np.frombuffer(contents, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if img is None:
            raise HTTPException(status_code=400, detail="Uploaded file is not a valid image")

        h, w, _ = img.shape

        # Resize image for performance and visualization (max dimension 256)
        max_dim = 256
        if h > max_dim or w > max_dim:
            if h > w:
                new_h = max_dim
                new_w = int(w * (max_dim / h))
            else:
                new_w = max_dim
                new_h = int(h * (max_dim / w))
            img_resized = cv2.resize(img, (new_w, new_h), interpolation=cv2.INTER_AREA)
        else:
            img_resized = img
            new_h, new_w = h, w

        # Convert to grayscale
        img_gray = cv2.cvtColor(img_resized, cv2.COLOR_BGR2GRAY)

        # 1. Run traditional filters (measure time)
        t_start = time.perf_counter()
        sobel_edge, prewitt_edge, canny_edge = engine.run_traditional(img_gray)
        t_traditional = (time.perf_counter() - t_start) * 1000  # ms

        # Measure individual times roughly for demonstration metrics
        t_start = time.perf_counter()
        _ = cv2.Sobel(img_gray, cv2.CV_64F, 1, 0, ksize=3)
        time_sobel = max(0.1, (time.perf_counter() - t_start) * 1000)

        t_start = time.perf_counter()
        _ = cv2.filter2D(img_gray.astype(np.float32), -1, engine.K_prewitt_h)
        time_prewitt = max(0.1, (time.perf_counter() - t_start) * 1000)

        t_start = time.perf_counter()
        _ = cv2.Canny(img_gray, 50, 150)
        time_canny = max(0.1, (time.perf_counter() - t_start) * 1000)

        # 2. Run SNN simulation (measure time)
        t_start = time.perf_counter()
        snn_edge, traces = engine.run_snn(
            img_gray,
            timesteps=timesteps,
            threshold=threshold,
            leak_rate=leak_rate
        )
        time_snn = (time.perf_counter() - t_start) * 1000  # ms

        # 3. Evaluate accuracy metrics
        metrics = engine.evaluate_metrics(img_gray, snn_edge, sobel_edge, prewitt_edge, canny_edge)

        # Attach latency metrics (rounded to 2 decimal places)
        metrics["snn"]["time_ms"] = round(time_snn, 2)
        metrics["sobel"]["time_ms"] = round(time_sobel, 2)
        metrics["prewitt"]["time_ms"] = round(time_prewitt, 2)
        metrics["canny"]["time_ms"] = round(time_canny, 2)

        # Encode resulting images to base64
        return {
            "width": new_w,
            "height": new_h,
            "original": encode_img_to_base64(img_resized),
            "grayscale": encode_img_to_base64(img_gray),
            "sobel": encode_img_to_base64(sobel_edge),
            "prewitt": encode_img_to_base64(prewitt_edge),
            "canny": encode_img_to_base64(canny_edge),
            "snn": encode_img_to_base64(snn_edge),
            "metrics": metrics,
            "traces": traces
        }

    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")
